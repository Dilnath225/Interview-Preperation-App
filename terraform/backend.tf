# ============================================================================
# AI Mentor — Terraform Remote State Backend (Google Cloud Storage)
#
# Provides centralized team/CI state storage, encryption at rest, object
# versioning for state rollback, and native GCS object-generation state locking.
#
# ── Bootstrap Instructions (Run Once Before Uncommenting `backend "gcs"`) ──
#
# 1. Create the dedicated GCS state bucket in `<YOUR_GCP_PROJECT_ID>` (`asia-south1`)
#    with Uniform Bucket-Level Access and Public Access Prevention enforced:
#
#    gcloud storage buckets create gs://<YOUR_TFSTATE_BUCKET> \
#      --project=<YOUR_GCP_PROJECT_ID> \
#      --location=asia-south1 \
#      --uniform-bucket-level-access \
#      --public-access-prevention
#
# 2. Enable Object Versioning to protect against accidental state corruption:
#
#    gcloud storage buckets update gs://<YOUR_TFSTATE_BUCKET> --versioning
#
# 3. Uncomment the `terraform { backend "gcs" { ... } }` block below and
#    migrate your existing local `terraform.tfstate` seamlessly with zero drift:
#
#    cd terraform
#    terraform init -migrate-state
# ============================================================================

# terraform {
#   backend "gcs" {
#     bucket = "<YOUR_TFSTATE_BUCKET>"
#     prefix = "ai-mentor/prod"
#   }
# }
