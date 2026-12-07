# AI Mentor — Production Google Cloud Run Terraform Configuration

Manages the live production Google Cloud Run microservices in **`quick-read-ocr`** (`asia-south1`):
- `google_cloud_run_v2_service.ai_mentor_backend` (`ai-mentor-backend`)
- `google_cloud_run_v2_service.ai_mentor_ml` (`ai-mentor-ml`)

## Security & Zero-Downtime Rules
- Sensitive values (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `SMTP_PASS`) are **never hardcoded** in `.tf` files; they are loaded locally via `terraform.tfvars` (excluded by `.gitignore`).
- `prevent_destroy = true` is enabled on both production services to block accidental deletion or destructive replacement.

## Usage

```powershell
cd terraform

# 1. Initialize provider
terraform init

# 2. Validate HCL syntax and formatting
terraform fmt -check
terraform validate

# 3. Verify zero drift against live GCP services
terraform plan
```
