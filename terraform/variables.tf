variable "project_id" {
  description = "Google Cloud Project ID"
  type        = string
  default     = "quick-read-ocr"
}

variable "region" {
  description = "Google Cloud region for Artifact Registry and Cloud Run"
  type        = string
  default     = "asia-south1"
}

variable "environment" {
  description = "Isolated environment suffix so Terraform NEVER collides with live production services"
  type        = string
  default     = "iac"

  validation {
    condition     = can(regex("^[a-z0-9-]+$", var.environment)) && var.environment != "prod"
    error_message = "environment must be lowercase alphanumeric/hyphens and not 'prod' to protect live production."
  }
}

variable "existing_backend_service_name" {
  description = "Name of the already-deployed live Cloud Run backend service (read-only lookup)"
  type        = string
  default     = "ai-mentor-backend"
}

variable "lookup_existing_backend" {
  description = "Whether to read metadata of the existing live Cloud Run backend via a read-only data source"
  type        = bool
  default     = true
}

variable "deploy_iac_services" {
  description = "Whether to deploy isolated *-iac Cloud Run services alongside Artifact Registry & Secret Manager"
  type        = bool
  default     = true
}

variable "allow_public_access" {
  description = "Grant allUsers Cloud Run Invoker role on the isolated IaC Cloud Run services"
  type        = bool
  default     = true
}

variable "backend_image" {
  description = "Container image for the isolated IaC backend service (defaults to Cloud Run hello image until custom image is pushed)"
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "backend_port" {
  description = "Container port for the isolated IaC backend service (use 5000 when deploying the real AI Mentor backend image)"
  type        = number
  default     = 8080
}

variable "ml_image" {
  description = "Container image for the isolated IaC ML microservice"
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "ml_port" {
  description = "Container port for the isolated IaC ML microservice (use 8001 when deploying the real FastAPI ML image)"
  type        = number
  default     = 8080
}

variable "admin_image" {
  description = "Container image for the isolated IaC Admin Operations Portal"
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}

variable "admin_port" {
  description = "Container port for the isolated IaC Admin Portal (use 80 when deploying the real Nginx Admin image)"
  type        = number
  default     = 8080
}

variable "min_instances" {
  description = "Minimum Cloud Run instances (0 = scale to zero for $0 idle cost)"
  type        = number
  default     = 0
}

variable "max_instances" {
  description = "Maximum Cloud Run instances"
  type        = number
  default     = 2
}
