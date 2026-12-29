variable "account_id" {
  type = string
}

variable "host" {
  type        = string
  description = "shop의 호스트 이름. shop-api wrangler.jsonc의 routes와 같아야 한다"
}

variable "path" {
  type        = string
  default     = "api/seller"
  description = "보호할 경로. shop-api의 파트너 관리 API 경로와 같아야 한다"
}

variable "allowed_emails" {
  type        = list(string)
  description = "파트너로 로그인할 수 있는 이메일"

  validation {
    condition     = length(var.allowed_emails) > 0
    error_message = "허용 이메일이 하나 이상 있어야 한다."
  }
}
