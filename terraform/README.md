# AI Mentor — Production Google Cloud Run Terraform Configuration

Manages the live production Google Cloud Run microservices and Secret Manager secrets in **`<YOUR_GCP_PROJECT_ID>`** (`asia-south1`):
- `google_cloud_run_v2_service.ai_mentor_backend` (`ai-mentor-backend`)
- `google_cloud_run_v2_service.ai_mentor_ml` (`ai-mentor-ml`)
- `google_secret_manager_secret.app_secrets[*]` + IAM-scoped `roles/secretmanager.secretAccessor` bindings (`secrets.tf`)
- GCS Remote State backend with native state locking (`backend.tf`)

## Security & Zero-Downtime Rules
- Sensitive values (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `SMTP_USER`, `SMTP_PASS`) are **never hardcoded** in `.tf` files; they are managed via **Google Secret Manager** (`secrets.tf`) and injected into Cloud Run via `value_source.secret_key_ref`.
- `deletion_protection = true` and `prevent_destroy = true` are enforced on both production Cloud Run services to block accidental deletion or destructive replacement.

## Bootstrapping GCS Remote State (`backend.tf`)

```powershell
# 1. Create versioned, private GCS state bucket
gcloud storage buckets create gs://<YOUR_TFSTATE_BUCKET> `
  --project=<YOUR_GCP_PROJECT_ID> `
  --location=asia-south1 `
  --uniform-bucket-level-access `
  --public-access-prevention

gcloud storage buckets update gs://<YOUR_TFSTATE_BUCKET> --versioning

# 2. Uncomment the `backend "gcs"` block in terraform/backend.tf, then migrate state:
cd terraform
terraform init -migrate-state
```

## Standard Workflow

```powershell
cd terraform

# 1. Format & validate HCL syntax
terraform fmt -check
terraform validate

# 2. Preview Secret Manager & Cloud Run changes (verify 0 to destroy)
terraform plan
```
