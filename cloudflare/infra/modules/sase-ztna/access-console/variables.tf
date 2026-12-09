variable "account_id" {
  type = string
}

variable "domain" {
  type        = string
  description = "console의 호스트 이름. console-api wrangler.jsonc의 routes와 같아야 한다"
}

variable "allowed_emails" {
  type        = list(string)
  description = "console에 로그인할 수 있는 이메일"

  validation {
    condition     = length(var.allowed_emails) > 0
    error_message = "허용 이메일이 하나 이상 있어야 한다."
  }
}
