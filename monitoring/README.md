# AI Mentor — Enterprise Full-Observability Stack (Metrics, Logs & Distributed Tracing)

Production-ready SRE observability triad (**Metrics + Logs + Distributed Traces**) using **Prometheus**, **Grafana**, **Alertmanager**, **Node Exporter**, **cAdvisor**, **Grafana Loki**, **Promtail**, and **Jaeger (OTLP)**, coupled with `/metrics` and toggleable **OpenTelemetry (`OTEL_ENABLED`)** instrumentation on both `ai-mentor-backend` (Node.js/Express) and `ai-mentor-ml` (Python FastAPI).

## Port Mappings (Non-Conflicting with App Ports)

| Service | Image (Pinned) | Host Port | Container Port | Purpose |
| :--- | :--- | :---: | :---: | :--- |
| **Grafana** | `grafana/grafana:11.2.2` | `3001` | `3000` | Unified Metrics, Logs & Traces UI (`admin` / set via `GF_ADMIN_PASSWORD`) |
| **Prometheus** | `prom/prometheus:v2.54.1` | `9090` | `9090` | Metrics TSDB (15s scrape interval, 15d retention) |
| **Alertmanager** | `prom/alertmanager:v0.27.0` | `9093` | `9093` | Alert routing & deduplication |
| **Loki** | `grafana/loki:3.1.1` | `3100` | `3100` | Centralized log aggregation engine (TSDB v13, 15d retention) |
| **Promtail** | `grafana/promtail:3.1.1` | — | `9080` | Docker container log shipper + JSON `trace_id` extractor |
| **Jaeger** | `jaegertracing/all-in-one:1.60` | `16686` | `16686` | Distributed Tracing Query UI & Grafana API |
| **Jaeger OTLP** | `jaegertracing/all-in-one:1.60` | `4317` / `4318` | `4317` / `4318` | OpenTelemetry OTLP gRPC (`4317`) & HTTP (`4318`) receivers |
| **Node Exporter** | `prom/node-exporter:v1.8.2` | `9100` | `9100` | Host CPU, memory, disk I/O, network metrics |
| **cAdvisor** | `gcr.io/cadvisor/cadvisor:v0.49.1` | `8085` | `8080` | Container CPU, memory, network metrics |
| *Backend API* | — | *5000* | *5000* | Node.js `/metrics` + OTel W3C `traceparent` propagation |
| *ML Service* | — | *8001* | *8001* | FastAPI `/metrics` + OTel child span instrumentation |

## Quick Start

```powershell
# 1. Start the full observability stack
cd monitoring
docker compose up -d

# 2. (Optional) Enable OpenTelemetry export when running Backend & ML locally:
$env:OTEL_ENABLED="true"
$env:OTEL_EXPORTER_OTLP_ENDPOINT="http://localhost:4318"
```

> **Safe Default (`OTEL_ENABLED=false`):** By default, `OTEL_ENABLED` is `false` on both `backend/` and `ML-model/`, ensuring local development and serverless Cloud Run revisions never fail when no OTLP collector is reachable.

## Verification Steps

1. **Metrics (Prometheus):**
   - `http://localhost:9090/targets` — verify `prometheus`, `node-exporter`, `cadvisor`, `ai-mentor-backend`, and `ai-mentor-ml` are **UP**.
2. **Centralized Logs (Grafana Loki + Promtail):**
   - Open Grafana (`http://localhost:3001`) → **Explore** → select **Loki** datasource → query `{container=~"ai-mentor.*"}`.
3. **Distributed Tracing (OpenTelemetry + Jaeger):**
   - Open Jaeger UI (`http://localhost:16686`) or Grafana **Explore** → select **Jaeger** datasource.
   - Requests flowing from `ai-mentor-backend` → `ai-mentor-ml` propagate W3C `traceparent` headers automatically and link back to Loki logs via `trace_id`.
