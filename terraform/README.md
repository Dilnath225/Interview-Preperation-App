# AI Mentor — Google Cloud Terraform Infrastructure (Production-Safe)

This directory provisions Google Cloud infrastructure for **AI Mentor** in `quick-read-ocr` (`asia-south1`) **without modifying or disrupting the live production `ai-mentor-backend` Cloud Run deployment**.

## Production Safety Design
- **Read-Only Live Lookup:** `ai-mentor-backend` is referenced strictly via `data "google_cloud_run_v2_service"` — Terraform never edits, redeploys, or deletes it.
- **Isolated Namespace (`environment = "iac"`):** All managed resources use the `ai-mentor-iac-*` prefix (`ai-mentor-iac-docker`, `ai-mentor-iac-runner`, `ai-mentor-iac-backend`, `ai-mentor-iac-ml`, `ai-mentor-iac-admin`).
- **Safe Teardown (`disable_on_destroy = false`):** Running `terraform destroy` cleans up only the `ai-mentor-iac-*` resources and **never** disables GCP APIs used by live production.

## Quick Start Commands

```powershell
# 1. Authenticate Google Cloud SDK for Terraform
gcloud auth application-default login

# 2. Initialize Terraform providers
cd terraform
terraform init

# 3. Validate syntax & formatting
terraform fmt -check
terraform validate

# 4. Preview execution plan (verifies zero changes to live ai-mentor-backend)
terraform plan

# 5. Provision isolated IaC resources
terraform apply
```
