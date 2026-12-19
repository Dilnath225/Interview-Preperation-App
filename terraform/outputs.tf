output "ai_mentor_backend_url" {
  description = "Live production URL of ai-mentor-backend Cloud Run service"
  value       = google_cloud_run_v2_service.ai_mentor_backend.uri
}

output "ai_mentor_backend_latest_revision" {
  description = "Latest ready revision of ai-mentor-backend"
  value       = google_cloud_run_v2_service.ai_mentor_backend.latest_ready_revision
}

output "ai_mentor_ml_url" {
  description = "Live production URL of ai-mentor-ml Cloud Run service"
  value       = google_cloud_run_v2_service.ai_mentor_ml.uri
}

output "ai_mentor_ml_latest_revision" {
  description = "Latest ready revision of ai-mentor-ml"
  value       = google_cloud_run_v2_service.ai_mentor_ml.latest_ready_revision
}

output "secret_manager_secret_ids" {
  description = "Google Secret Manager secret IDs managed for AI Mentor Cloud Run services"
  value       = { for k, s in google_secret_manager_secret.app_secrets : k => s.secret_id }
}
