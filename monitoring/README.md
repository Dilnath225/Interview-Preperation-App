# AI Mentor — Enterprise Observability & Monitoring Stack

Production-ready SRE observability stack using **Prometheus**, **Grafana**, **Alertmanager**, **Node Exporter**, and **cAdvisor**, plus `/metrics` instrumentation on both `ai-mentor-backend` (Node.js/Express) and `ai-mentor-ml` (Python FastAPI).

## Port Mappings (Non-Conflicting with App Ports)

| Service | Host Port | Container Port | Purpose |
| :--- | :---: | :---: | :--- |
| **Grafana** | `3001` | `3000` | Pre-provisioned SRE Dashboards (`admin` / `aimentor_grafana_2026`) |
| **Prometheus** | `9090` | `9090` | Metrics TSDB (15s scrape interval, 15d retention) |
| **Alertmanager** | `9093` | `9093` | Alert routing & deduplication |
| **Node Exporter** | `9100` | `9100` | Host CPU, memory, disk I/O, network metrics |
| **cAdvisor** | `8085` | `8080` | Container CPU, memory, network metrics |
| *Backend API* | *5000* | *5000* | Existing Node.js `/metrics` endpoint |
| *ML Service* | *8001* | *8001* | Existing FastAPI `/metrics` endpoint |

## Quick Start

```powershell
# 1. Start the core application stack (from project root)
docker compose up -d --build

# 2. Start the monitoring stack
cd monitoring
docker compose up -d
```

## Verification Steps

1. **Check Application `/metrics` Endpoints:**
   - Backend: `http://localhost:5000/metrics`
   - ML Service: `http://localhost:8001/metrics`
2. **Check Prometheus Targets:**
   - Open `http://localhost:9090/targets` — all 5 jobs (`prometheus`, `node-exporter`, `cadvisor`, `ai-mentor-backend`, `ai-mentor-ml`) should show **UP**.
3. **Check Alert Rules:**
   - Open `http://localhost:9090/alerts` to verify `HighHostCPUUsage`, `HighHostMemoryUsage`, `ServiceTargetDown`, and `HighHTTP5xxErrorRate`.
4. **Open Grafana Dashboards:**
   - Open `http://localhost:3001` (login: `admin` / `aimentor_grafana_2026`).
   - Prometheus is pre-configured as the default datasource and 3 dashboards (**API Golden Signals**, **Node Exporter Host Metrics**, **Docker Container Metrics**) are automatically loaded.

## Kubernetes Deployment (`k8s/monitoring/`)

```bash
kubectl apply -f k8s/monitoring/
```
