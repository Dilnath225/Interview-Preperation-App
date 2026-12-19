"""
Unit Tests for AI Mentor FastAPI ML Microservice
================================================
Verifies core service health, Prometheus /metrics exposure, request validation,
and RAG status contracts without external LLM network calls.
"""

from unittest.mock import patch
from fastapi.testclient import TestClient

from main import app


def test_root_endpoint_returns_service_metadata():
    with patch("services.rag_service.RAGService.initialize", return_value=True):
        with TestClient(app) as client:
            response = client.get("/")
            assert response.status_code == 200
            body = response.json()
            assert body["status"] == "online"
            assert "/health" in body["endpoints"]


def test_health_endpoint_reports_healthy():
    mock_status = {"initialized": True, "document_count": 42}
    with (
        patch("services.rag_service.RAGService.initialize", return_value=True),
        patch("services.rag_service.RAGService.get_status", return_value=mock_status),
    ):
        with TestClient(app) as client:
            response = client.get("/health")
            assert response.status_code == 200
            body = response.json()
            assert body["status"] == "healthy"
            assert body["service"] == "ML-model"
            assert body["rag_initialized"] is True
            assert body["rag_document_count"] == 42


def test_prometheus_metrics_endpoint_exposed():
    with patch("services.rag_service.RAGService.initialize", return_value=True):
        with TestClient(app) as client:
            client.get("/health")
            metrics_res = client.get("/metrics")
            assert metrics_res.status_code == 200
            assert "http_requests_total" in metrics_res.text or "python_info" in metrics_res.text


def test_empty_chat_payload_returns_400():
    with patch("services.rag_service.RAGService.initialize", return_value=True):
        with TestClient(app) as client:
            response = client.post("/api/ai/chat", json={"message": "   "})
            assert response.status_code == 400
            assert "cannot be empty" in response.json()["detail"].lower()


def test_empty_evaluate_answer_returns_400():
    with patch("services.rag_service.RAGService.initialize", return_value=True):
        with TestClient(app) as client:
            response = client.post(
                "/api/ai/evaluate-answer",
                json={"question": "Explain SOLID", "answer": "  "},
            )
            assert response.status_code == 400


def test_empty_ats_resume_text_returns_400():
    with patch("services.rag_service.RAGService.initialize", return_value=True):
        with TestClient(app) as client:
            response = client.post("/api/ai/ats-diagnostic", json={"text": ""})
            assert response.status_code == 400


def test_opentelemetry_defaults_to_disabled_without_collector(monkeypatch):
    from tracing import is_otel_enabled, setup_opentelemetry

    monkeypatch.delenv("OTEL_ENABLED", raising=False)
    assert is_otel_enabled() is False
    assert setup_opentelemetry(app) is False

