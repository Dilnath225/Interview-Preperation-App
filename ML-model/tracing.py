"""
OpenTelemetry Distributed Tracing Setup for AI Mentor FastAPI ML Service
========================================================================
Controlled via environment variables so local dev and serverless environments
never fail when no OTLP collector (Jaeger/Tempo) is running:
  - OTEL_ENABLED=false                 (default: disabled / safe no-op)
  - OTEL_SERVICE_NAME=ai-mentor-ml
  - OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
"""

import os
from fastapi import FastAPI, Request


def is_otel_enabled() -> bool:
    return os.getenv("OTEL_ENABLED", "false").strip().lower() in ("true", "1", "yes")


def setup_opentelemetry(app: FastAPI) -> bool:
    """
    Configure W3C TraceContext extraction, FastAPI span instrumentation, and
    OTLP HTTP trace export to Jaeger/Tempo when OTEL_ENABLED=true.
    """
    if not is_otel_enabled():
        return False

    try:
        from opentelemetry import trace
        from opentelemetry.sdk.resources import Resource
        from opentelemetry.sdk.trace import TracerProvider
        from opentelemetry.sdk.trace.export import BatchSpanProcessor
        from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
        from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
        from opentelemetry.instrumentation.requests import RequestsInstrumentor
    except ImportError as exc:
        print(f"[OTel] Warning: OpenTelemetry packages unavailable ({exc}). Tracing disabled.")
        return False

    service_name = os.getenv("OTEL_SERVICE_NAME", "ai-mentor-ml").strip() or "ai-mentor-ml"
    raw_endpoint = os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://localhost:4318").strip().rstrip("/")
    traces_endpoint = (
        raw_endpoint if raw_endpoint.endswith("/v1/traces") else f"{raw_endpoint}/v1/traces"
    )

    resource = Resource.create(
        {
            "service.name": service_name,
            "service.version": "2.0.0",
            "deployment.environment": os.getenv("NODE_ENV", os.getenv("ENVIRONMENT", "production")),
        }
    )

    provider = TracerProvider(resource=resource)
    exporter = OTLPSpanExporter(endpoint=traces_endpoint)
    provider.add_span_processor(BatchSpanProcessor(exporter))
    trace.set_tracer_provider(provider)

    FastAPIInstrumentor.instrument_app(
        app,
        tracer_provider=provider,
        excluded_urls="metrics",
    )
    RequestsInstrumentor().instrument(tracer_provider=provider)

    @app.middleware("http")
    async def attach_trace_id_header(request: Request, call_next):
        response = await call_next(request)
        span = trace.get_current_span()
        if span and span.get_span_context().is_valid:
            trace_id_hex = format(span.get_span_context().trace_id, "032x")
            response.headers["X-Trace-Id"] = trace_id_hex
        return response

    print(f"[OTel] Distributed tracing enabled for '{service_name}' -> {traces_endpoint}")
    return True
