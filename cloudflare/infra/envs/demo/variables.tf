variable "account_id" {
  type        = string
  description = "데모에 쓰는 Cloudflare 계정 ID"
}

variable "zone_name" {
  type        = string
  description = "데모 zone의 도메인 (예: example.com). zone ID는 이 이름으로 찾는다"
}

variable "subdomain_prefix" {
  type        = string
  default     = "cf-demo"
  description = "서브도메인 앞에 붙이는 값. <prefix>-shop, <prefix>-console, <prefix>-media가 된다"
}

variable "console_allowed_emails" {
  type        = list(string)
  description = "console에 로그인할 수 있는 이메일. 일회용 PIN을 이 주소로 받는다"
}

variable "seller_allowed_emails" {
  type        = list(string)
  description = "shop에서 솔루션을 등록할 수 있는 이메일"
}
