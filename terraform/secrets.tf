# ============================================================================
# AI Mentor — Google Secret Manager & Least-Privilege IAM Access
#
# Replaces plaintext Cloud Run environment variables with encrypted, versioned,
# IAM-scoped Secret Manager references (`roles/secretmanager.secretAccessor`).
# ============================================================================

locals {
  managed_secrets = {
    jwt_secret = {
      secret_id   = "ai-mentor-jwt-secret"
      description = "JWT signing secret for AI Mentor authentication"
      value       = var.jwt_secret
    }
    database_url = {
      secret_id   = "ai-mentor-database-url"
      description = "Supabase PostgreSQL connection pooler URL (Prisma runtime)"
      value       = var.database_url
    }
    direct_url = {
      secret_id   = "ai-mentor-direct-url"
      description = "Supabase PostgreSQL direct connection URL (Prisma migrations)"
      value       = var.direct_url
    }
    gemini_api_key = {
      secret_id   = "ai-mentor-gemini-api-key"
      description = "Google Gemini API key shared by Backend and ML microservice"
      value       = var.gemini_api_key
    }
    openai_api_key = {
      secret_id   = "ai-mentor-openai-api-key"
      description = "OpenAI API key for AI Mentor backend services"
      value       = var.openai_api_key
    }
    smtp_user = {
      secret_id   = "ai-mentor-smtp-user"
      description = "SMTP sender account for transactional recruitment emails"
      value       = var.smtp_user
    }
    smtp_pass = {
      secret_id   = "ai-mentor-smtp-pass"
      description = "SMTP application password for transactional recruitment emails"
      value       = var.smtp_pass
    }
  }

  # A secret reference is wired into Cloud Run when `use_secret_manager = true`
  # AND either a non-empty value is supplied in `terraform.tfvars` (to seed a
  # secret version) OR `assume_external_secret_versions = true` (CI/CD mode
  # where Secret Manager versions already exist in GCP).
  secret_ref_enabled = {
    for key, cfg in local.managed_secrets :
    key => var.use_secret_manager && (
      var.assume_external_secret_versions || nonsensitive(cfg.value != "")
    )
  }
}

# ── 1. Ensure Google Secret Manager API is Enabled ──
resource "google_project_service" "secretmanager" {
  project                    = var.project_id
  service                    = "secretmanager.googleapis.com"
  disable_on_destroy         = false
  disable_dependent_services = false
}

# ── 2. Secret Manager Secret Containers ──
resource "google_secret_manager_secret" "app_secrets" {
  for_each = local.managed_secrets

  project   = var.project_id
  secret_id = each.value.secret_id

  labels = {
    app        = "ai-mentor"
    managed_by = "terraform"
  }

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

# ── 3. Secret Versions (Seeded Only When Non-Empty Value Provided in tfvars) ──
resource "google_secret_manager_secret_version" "app_secret_versions" {
  for_each = {
    for key, cfg in local.managed_secrets :
    key => cfg if var.manage_secret_versions && nonsensitive(cfg.value != "")
  }

  secret      = google_secret_manager_secret.app_secrets[each.key].id
  secret_data = each.value.value
}

# ── 4. Least-Privilege IAM Binding for Cloud Run Runtime Service Account ──
resource "google_secret_manager_secret_iam_member" "cloud_run_secret_accessor" {
  for_each = local.managed_secrets

  project   = var.project_id
  secret_id = google_secret_manager_secret.app_secrets[each.key].secret_id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${var.cloud_run_service_account}"
}
