# sase-ztna/access-admin: shop의 파트너 관리 API(/api/seller/)를 Access 뒤에 둔다.
# 마켓플레이스 화면과 조회 API는 공개로 두고, 솔루션 등록과 업로드만 로그인을 요구한다.

terraform {
  required_providers {
    cloudflare = {
      source = "cloudflare/cloudflare"
    }
  }
}

resource "cloudflare_zero_trust_access_policy" "allow" {
  account_id = var.account_id
  name       = "demo-shop-seller-allow"
  decision   = "allow"
  include    = [for email in var.allowed_emails : { email = { email = email } }]
}

resource "cloudflare_zero_trust_access_application" "seller" {
  account_id       = var.account_id
  name             = "Demo shop seller"
  type             = "self_hosted"
  domain           = "${var.host}/${var.path}"
  session_duration = "24h"
  policies = [{
    id         = cloudflare_zero_trust_access_policy.allow.id
    precedence = 1
  }]
}
