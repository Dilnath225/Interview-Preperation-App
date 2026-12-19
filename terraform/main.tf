# ============================================================================
# AI Mentor — Production Google Cloud Run Infrastructure (Imported Live State)
#
# Manages the existing live production Cloud Run services in `var.project_id`
# (`var.region`) with zero downtime and zero secret hardcoding:
#   1. google_cloud_run_v2_service.ai_mentor_backend
#   2. google_cloud_run_v2_service.ai_mentor_ml
# ============================================================================

# ── 1. Production Backend API Service (ai-mentor-backend) ──
resource "google_cloud_run_v2_service" "ai_mentor_backend" {
  name                 = "ai-mentor-backend"
  location             = var.region
  project              = var.project_id
  ingress              = "INGRESS_TRAFFIC_ALL"
  invoker_iam_disabled = true
  deletion_protection  = true

  scaling {
    min_instance_count = 0
  }

  template {
    service_account                  = var.cloud_run_service_account
    timeout                          = "300s"
    max_instance_request_concurrency = 80

    containers {
      name  = "placeholder-1"
      image = var.backend_image

      ports {
        name           = "http1"
        container_port = 5000
      }

      resources {
        limits = {
          cpu    = "1000m"
          memory = "1Gi"
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }

      startup_probe {
        failure_threshold = 1
        period_seconds    = 240
        timeout_seconds   = 240
        tcp_socket {
          port = 5000
        }
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }
      env {
        name  = "CLIENT_URL"
        value = "*"
      }
      env {
        name  = "JWT_SECRET"
        value = local.secret_ref_enabled["jwt_secret"] ? null : var.jwt_secret

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["jwt_secret"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["jwt_secret"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "JWT_EXPIRES_IN"
        value = var.jwt_expires_in
      }
      env {
        name  = "DATABASE_URL"
        value = local.secret_ref_enabled["database_url"] ? null : var.database_url

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["database_url"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["database_url"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "DIRECT_URL"
        value = local.secret_ref_enabled["direct_url"] ? null : var.direct_url

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["direct_url"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["direct_url"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "GEMINI_API_KEY"
        value = local.secret_ref_enabled["gemini_api_key"] ? null : var.gemini_api_key

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["gemini_api_key"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["gemini_api_key"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "OPENAI_API_KEY"
        value = local.secret_ref_enabled["openai_api_key"] ? null : var.openai_api_key

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["openai_api_key"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["openai_api_key"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "ML_SERVICE_URL"
        value = var.ml_service_url
      }
      env {
        name  = "SMTP_HOST"
        value = var.smtp_host
      }
      env {
        name  = "SMTP_PORT"
        value = var.smtp_port
      }
      env {
        name  = "SMTP_USER"
        value = local.secret_ref_enabled["smtp_user"] ? null : var.smtp_user

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["smtp_user"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["smtp_user"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "SMTP_PASS"
        value = local.secret_ref_enabled["smtp_pass"] ? null : var.smtp_pass

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["smtp_pass"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["smtp_pass"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "SMTP_FROM"
        value = "AI Mentor"
      }

      dynamic "env" {
        for_each = var.backend_extra_env
        content {
          name  = env.key
          value = env.value
        }
      }

      env {
        name  = "SUPER_ADMIN_EMAIL"
        value = var.super_admin_email
      }
    }
  }

  depends_on = [
    google_secret_manager_secret_version.app_secret_versions,
    google_secret_manager_secret_iam_member.cloud_run_secret_accessor,
  ]

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      client,
      client_version,
      labels,
      annotations,
      template[0].labels,
      template[0].annotations,
      template[0].containers[0].image,
    ]
  }
}

# ── 2. Production FastAPI ML Microservice (ai-mentor-ml) ──
resource "google_cloud_run_v2_service" "ai_mentor_ml" {
  name                 = "ai-mentor-ml"
  location             = var.region
  project              = var.project_id
  ingress              = "INGRESS_TRAFFIC_ALL"
  invoker_iam_disabled = true
  deletion_protection  = true

  scaling {
    min_instance_count = 0
  }

  template {
    service_account                  = var.cloud_run_service_account
    timeout                          = "300s"
    max_instance_request_concurrency = 80

    scaling {
      min_instance_count = 0
      max_instance_count = 3
    }

    containers {
      name  = "placeholder-1"
      image = var.ml_image

      ports {
        name           = "http1"
        container_port = 8001
      }

      resources {
        limits = {
          cpu    = "1000m"
          memory = "2Gi"
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }

      startup_probe {
        failure_threshold = 1
        period_seconds    = 240
        timeout_seconds   = 240
        tcp_socket {
          port = 8001
        }
      }

      env {
        name  = "GEMINI_API_KEY"
        value = local.secret_ref_enabled["gemini_api_key"] ? null : var.gemini_api_key

        dynamic "value_source" {
          for_each = local.secret_ref_enabled["gemini_api_key"] ? [1] : []
          content {
            secret_key_ref {
              secret  = google_secret_manager_secret.app_secrets["gemini_api_key"].secret_id
              version = "latest"
            }
          }
        }
      }
      env {
        name  = "HOST"
        value = "0.0.0.0"
      }
    }
  }

  depends_on = [
    google_secret_manager_secret_version.app_secret_versions,
    google_secret_manager_secret_iam_member.cloud_run_secret_accessor,
  ]

  lifecycle {
    prevent_destroy = true
    ignore_changes = [
      client,
      client_version,
      labels,
      annotations,
      template[0].labels,
      template[0].annotations,
      template[0].containers[0].image,
    ]
  }
}
