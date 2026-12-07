# ============================================================================
# AI Mentor — Production-Safe Google Cloud Infrastructure as Code (Terraform)
#
# SAFETY GUARANTEES FOR EXISTING LIVE DEPLOYMENT:
# 1. Existing live `ai-mentor-backend` is ONLY accessed via a read-only `data`
#    block — Terraform NEVER modifies, restarts, or deletes your live service.
# 2. All Terraform-created resources are namespaced with `-${var.environment}`
#    (default: `-iac`) so zero resource names collide with live production.
# 3. `disable_on_destroy = false` on all API services ensures `terraform destroy`
#    NEVER disables Cloud Run or breaks existing live deployments.
# ============================================================================

locals {
  name_prefix = "ai-mentor-${var.environment}"
  common_labels = {
    app         = "ai-mentor"
    environment = var.environment
    managed_by  = "terraform"
  }
  required_apis = [
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "secretmanager.googleapis.com",
    "iam.googleapis.com",
  ]
}

# ── 1. Enable Required GCP APIs Safely (Never disables on destroy) ──
resource "google_project_service" "apis" {
  for_each = toset(local.required_apis)

  project                    = var.project_id
  service                    = each.value
  disable_on_destroy         = false
  disable_dependent_services = false
}

# ── 2. Read-Only Lookup of Existing Live Production Cloud Run Service ──
# Strictly read-only: Terraform never alters `data` resources.
data "google_cloud_run_v2_service" "existing_live_backend" {
  count    = var.lookup_existing_backend ? 1 : 0
  name     = var.existing_backend_service_name
  location = var.region
  project  = var.project_id

  depends_on = [google_project_service.apis]
}

# ── 3. Isolated Docker Artifact Registry Repository ──
resource "google_artifact_registry_repository" "docker_repo" {
  project       = var.project_id
  location      = var.region
  repository_id = "${local.name_prefix}-docker"
  description   = "Docker container registry for AI Mentor (${var.environment})"
  format        = "DOCKER"
  labels        = local.common_labels

  depends_on = [google_project_service.apis]
}

# ── 4. Least-Privilege Dedicated Cloud Run Service Account ──
resource "google_service_account" "cloud_run_sa" {
  project      = var.project_id
  account_id   = "${local.name_prefix}-runner"
  display_name = "AI Mentor Cloud Run Execution SA (${var.environment})"
  description  = "Least-privilege runtime identity for isolated AI Mentor Cloud Run services"

  depends_on = [google_project_service.apis]
}

# ── 5. Secret Manager Containers (No plaintext secrets stored in Git) ──
resource "google_secret_manager_secret" "jwt_secret" {
  project   = var.project_id
  secret_id = "${local.name_prefix}-jwt-secret"
  labels    = local.common_labels

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret" "database_url" {
  project   = var.project_id
  secret_id = "${local.name_prefix}-database-url"
  labels    = local.common_labels

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_iam_member" "jwt_secret_accessor" {
  project   = var.project_id
  secret_id = google_secret_manager_secret.jwt_secret.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.cloud_run_sa.email}"
}

resource "google_secret_manager_secret_iam_member" "db_url_accessor" {
  project   = var.project_id
  secret_id = google_secret_manager_secret.database_url.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.cloud_run_sa.email}"
}

# ── 6. Isolated Cloud Run v2 Services (Namespaced as *-iac, untouched live prod) ──

# 6A. Isolated Backend API Service
resource "google_cloud_run_v2_service" "backend_iac" {
  count               = var.deploy_iac_services ? 1 : 0
  name                = "${local.name_prefix}-backend"
  location            = var.region
  project             = var.project_id
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false
  labels              = local.common_labels

  template {
    service_account = google_service_account.cloud_run_sa.email

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.backend_image

      ports {
        container_port = var.backend_port
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle = true
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "UPLOADS_DIR"
        value = "./uploads"
      }
    }
  }

  lifecycle {
    ignore_changes = [
      client,
      client_version,
    ]
  }

  depends_on = [google_project_service.apis]
}

# 6B. Isolated FastAPI ML Microservice
resource "google_cloud_run_v2_service" "ml_iac" {
  count               = var.deploy_iac_services ? 1 : 0
  name                = "${local.name_prefix}-ml"
  location            = var.region
  project             = var.project_id
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false
  labels              = local.common_labels

  template {
    service_account = google_service_account.cloud_run_sa.email

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.ml_image

      ports {
        container_port = var.ml_port
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "1Gi"
        }
        cpu_idle = true
      }
    }
  }

  lifecycle {
    ignore_changes = [
      client,
      client_version,
    ]
  }

  depends_on = [google_project_service.apis]
}

# 6C. Isolated Admin Live Operations Portal
resource "google_cloud_run_v2_service" "admin_iac" {
  count               = var.deploy_iac_services ? 1 : 0
  name                = "${local.name_prefix}-admin"
  location            = var.region
  project             = var.project_id
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false
  labels              = local.common_labels

  template {
    service_account = google_service_account.cloud_run_sa.email

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = var.max_instances
    }

    containers {
      image = var.admin_image

      ports {
        container_port = var.admin_port
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "256Mi"
        }
        cpu_idle = true
      }
    }
  }

  lifecycle {
    ignore_changes = [
      client,
      client_version,
    ]
  }

  depends_on = [google_project_service.apis]
}

# ── 7. Public Invoker IAM Bindings (Only for the isolated *-iac services) ──
resource "google_cloud_run_v2_service_iam_member" "backend_public" {
  count    = var.deploy_iac_services && var.allow_public_access ? 1 : 0
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.backend_iac[0].name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_cloud_run_v2_service_iam_member" "ml_public" {
  count    = var.deploy_iac_services && var.allow_public_access ? 1 : 0
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.ml_iac[0].name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

resource "google_cloud_run_v2_service_iam_member" "admin_public" {
  count    = var.deploy_iac_services && var.allow_public_access ? 1 : 0
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.admin_iac[0].name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
