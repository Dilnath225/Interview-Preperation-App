variable "project_id" {
  description = "Google Cloud Project ID"
  type        = string
  default     = "quick-read-ocr"
}

variable "region" {
  description = "Google Cloud region for Cloud Run services"
  type        = string
  default     = "asia-south1"
}

variable "cloud_run_service_account" {
  description = "Runtime IAM Service Account email used by Cloud Run services"
  type        = string
  default     = "121422847816-compute@developer.gserviceaccount.com"
}

variable "backend_image" {
  description = "Container image URI for ai-mentor-backend"
  type        = string
  default     = "asia-south1-docker.pkg.dev/quick-read-ocr/cloud-run-source-deploy/dilnath225-interview-preperation-app/ai-mentor-backend:231812d6d9d1c864f31e6198bc787e8e2f1e1564"
}

variable "ml_image" {
  description = "Container image URI for ai-mentor-ml"
  type        = string
  default     = "asia-south1-docker.pkg.dev/quick-read-ocr/cloud-run-source-deploy/dilnath225-interview-preperation-app/ai-mentor-ml:231812d6d9d1c864f31e6198bc787e8e2f1e1564"
}

variable "ml_service_url" {
  description = "Internal/public Cloud Run URL of ai-mentor-ml consumed by ai-mentor-backend"
  type        = string
  default     = "https://ai-mentor-ml-121422847816.asia-south1.run.app"
}

variable "super_admin_email" {
  description = "Super-Admin email for live telemetry operations portal"
  type        = string
  default     = "sunerarathnayaka@gmail.com"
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
