output "existing_live_backend_url" {
  description = "Read-only URL of the untouched live production Cloud Run backend"
  value       = var.lookup_existing_backend ? data.google_cloud_run_v2_service.existing_live_backend[0].uri : null
}

output "artifact_registry_repository_url" {
  description = "Docker repository URL in Google Artifact Registry"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.docker_repo.repository_id}"
}

output "cloud_run_service_account_email" {
  description = "Dedicated least-privilege Service Account email for Cloud Run"
  value       = google_service_account.cloud_run_sa.email
}

output "iac_backend_service_url" {
  description = "URL of the isolated Terraform-managed Backend Cloud Run service"
  value       = var.deploy_iac_services ? google_cloud_run_v2_service.backend_iac[0].uri : null
}

output "iac_ml_service_url" {
  description = "URL of the isolated Terraform-managed ML Cloud Run service"
  value       = var.deploy_iac_services ? google_cloud_run_v2_service.ml_iac[0].uri : null
}

output "iac_admin_portal_url" {
  description = "URL of the isolated Terraform-managed Admin Portal Cloud Run service"
  value       = var.deploy_iac_services ? google_cloud_run_v2_service.admin_iac[0].uri : null
}
