/**
 * OpenTelemetry Distributed Tracing Setup for AI Mentor Node.js Backend
 * =====================================================================
 * Must be imported at the very top of `src/server.ts` before `http` or `express`.
 *
 * Toggleable via environment variables so local development and serverless
 * deployments never crash when no OTLP collector (Jaeger/Tempo) is running:
 *   - OTEL_ENABLED=false                     (default: safe no-op)
 *   - OTEL_SERVICE_NAME=ai-mentor-backend
 *   - OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
 */

import 'dotenv/config';
import { trace } from '@opentelemetry/api';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';

export function isOtelEnabled(envValue = process.env.OTEL_ENABLED): boolean {
  if (!envValue) return false;
  return ['true', '1', 'yes'].includes(envValue.trim().toLowerCase());
}

export function getActiveTraceContext(): { traceId: string; spanId: string } | undefined {
  const span = trace.getActiveSpan();
  if (!span) return undefined;
  const ctx = span.spanContext();
  if (!ctx || !trace.isSpanContextValid(ctx)) return undefined;
  return {
    traceId: ctx.traceId,
    spanId: ctx.spanId,
  };
}

let sdkInstance: NodeSDK | null = null;

function bootstrapOpenTelemetry(): void {
  if (!isOtelEnabled()) {
    return;
  }

  try {
    const serviceName = process.env.OTEL_SERVICE_NAME?.trim() || 'ai-mentor-backend';
    const rawEndpoint = (process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim() || 'http://localhost:4318').replace(/\/+$/, '');
    const tracesUrl = rawEndpoint.endsWith('/v1/traces') ? rawEndpoint : `${rawEndpoint}/v1/traces`;

    const traceExporter = new OTLPTraceExporter({
      url: tracesUrl,
    });

    sdkInstance = new NodeSDK({
      resource: resourceFromAttributes({
        [ATTR_SERVICE_NAME]: serviceName,
        [ATTR_SERVICE_VERSION]: '1.0.0',
      }),
      traceExporter,
      instrumentations: [
        new HttpInstrumentation({
          ignoreIncomingRequestHook: (req) => req.url === '/metrics',
        }),
        new ExpressInstrumentation(),
      ],
    });

    sdkInstance.start();
    console.log(`🔭 [OTel] Distributed tracing enabled for '${serviceName}' -> ${tracesUrl}`);

    const gracefulShutdown = () => {
      sdkInstance?.shutdown().catch(() => {
        // Ignore collector shutdown errors during container teardown
      });
    };
    process.once('SIGTERM', gracefulShutdown);
    process.once('SIGINT', gracefulShutdown);
  } catch (err) {
    console.warn('⚠️ [OTel] Failed to initialize OpenTelemetry tracing (continuing without tracing):', err);
  }
}

bootstrapOpenTelemetry();
