variable "project_id" {
  description = "Google Cloud Project ID (set in local terraform.tfvars or via TF_VAR_project_id)"
  type        = string
  default     = "<YOUR_GCP_PROJECT_ID>"
}

variable "region" {
  description = "Google Cloud region for Cloud Run services"
  type        = string
  default     = "asia-south1"
}

variable "cloud_run_service_account" {
  description = "Runtime IAM Service Account email used by Cloud Run services"
  type        = string
  default     = "<PROJECT_NUMBER>-compute@developer.gserviceaccount.com"
}

variable "backend_image" {
  description = "Container image URI for ai-mentor-backend"
  type        = string
  default     = "asia-south1-docker.pkg.dev/<YOUR_GCP_PROJECT_ID>/<YOUR_GAR_REPO>/ai-mentor-backend:SET_IMMUTABLE_TAG"
}

variable "ml_image" {
  description = "Container image URI for ai-mentor-ml"
  type        = string
  default     = "asia-south1-docker.pkg.dev/<YOUR_GCP_PROJECT_ID>/<YOUR_GAR_REPO>/ai-mentor-ml:SET_IMMUTABLE_TAG"
}

variable "ml_service_url" {
  description = "Internal/private Cloud Run URL of ai-mentor-ml consumed by ai-mentor-backend"
  type        = string
  default     = "https://ai-mentor-ml-<PROJECT_HASH>.asia-south1.run.app"
}

variable "super_admin_email" {
  description = "Super-Admin email for live telemetry operations portal"
  type        = string
  default     = "admin@example.com"
}

variable "smtp_host" {
  description = "SMTP server hostname"
  type        = string
  default     = "smtp.gmail.com"
}

variable "smtp_port" {
  description = "SMTP server port"
  type        = string
  default     = "587"
}

variable "smtp_user" {
  description = "SMTP sender email address"
  type        = string
  default     = ""
  sensitive   = true
}

variable "smtp_pass" {
  description = "SMTP app password (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "database_url" {
  description = "PostgreSQL connection pooler URL (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "direct_url" {
  description = "PostgreSQL direct connection URL (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "jwt_secret" {
  description = "JWT signing secret (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "jwt_expires_in" {
  description = "JWT expiration duration"
  type        = string
  default     = "7d"
}

variable "gemini_api_key" {
  description = "Google Gemini API key (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "openai_api_key" {
  description = "OpenAI API key (sensitive — loaded via terraform.tfvars)"
  type        = string
  default     = ""
  sensitive   = true
}

variable "backend_extra_env" {
  description = "Additional environment variables present on live ai-mentor-backend"
  type        = map(string)
  default     = {}
}

variable "use_secret_manager" {
  description = "Inject sensitive credentials into Cloud Run via Google Secret Manager references instead of plain environment variables"
  type        = bool
  default     = true
}

variable "manage_secret_versions" {
  description = "Seed Google Secret Manager secret versions from non-empty sensitive variables in terraform.tfvars"
  type        = bool
  default     = true
}

variable "assume_external_secret_versions" {
  description = "Set true in CI/CD when Secret Manager versions are managed externally in GCP rather than passed via terraform.tfvars"
  type        = bool
  default     = false
}
