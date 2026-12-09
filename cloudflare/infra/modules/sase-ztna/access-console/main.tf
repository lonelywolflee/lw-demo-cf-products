# sase-ztna/access-console: 데모 console을 Access 뒤에 둔다.
# 허용한 이메일로 일회용 PIN을 받아 로그인한다. 일회용 PIN 로그인 방식은 계정의
# Zero Trust 설정에 이미 켜져 있다고 보고 여기서 만들지 않는다.

terraform {
  required_providers {
    cloudflare = {
      source = "cloudflare/cloudflare"
    }
  }
}

resource "cloudflare_zero_trust_access_policy" "allow" {
  account_id = var.account_id
  name       = "demo-console-allow"
  decision   = "allow"
  include    = [for email in var.allowed_emails : { email = { email = email } }]
}

resource "cloudflare_zero_trust_access_application" "console" {
  account_id       = var.account_id
  name             = "Demo console"
  type             = "self_hosted"
  domain           = var.domain
  session_duration = "24h"
  policies = [{
    id         = cloudflare_zero_trust_access_policy.allow.id
    precedence = 1
  }]
}
