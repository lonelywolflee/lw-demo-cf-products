# feature 하나가 모듈 하나다. 모듈 경로는 feature 식별자(<category>/<feature>)와 같다.

data "cloudflare_zone" "demo" {
  filter = {
    name = var.zone_name
  }
}

locals {
  zone_id = data.cloudflare_zone.demo.zone_id
  # Worker의 사용자 지정 도메인은 wrangler.jsonc의 routes가 만든다. 값이 서로 같아야 한다.
  shop_host    = "${var.subdomain_prefix}-shop.${var.zone_name}"
  console_host = "${var.subdomain_prefix}-console.${var.zone_name}"
  media_host   = "${var.subdomain_prefix}-media.${var.zone_name}"
}

module "developer_platform_r2" {
  source = "../../modules/developer-platform/r2"

  account_id    = var.account_id
  zone_id       = local.zone_id
  bucket_name   = "cf-demo-media"
  custom_domain = local.media_host

  private_bucket_name = "cf-demo-private"
  upload_origins      = ["https://${local.shop_host}"]
}

# developer-platform/media-transformations는 같은 zone 설정을 쓰므로 별도 모듈이 없다.
module "developer_platform_images" {
  source = "../../modules/developer-platform/images"

  zone_id = local.zone_id
}

# console은 버킷을 바꾸는 API를 가지므로 Worker를 배포하기 전에 적용한다.
module "sase_ztna_access_console" {
  source = "../../modules/sase-ztna/access-console"

  account_id     = var.account_id
  domain         = local.console_host
  allowed_emails = var.console_allowed_emails
}

# shop Worker를 배포하기 전에 적용한다.
module "sase_ztna_access_admin" {
  source = "../../modules/sase-ztna/access-admin"

  account_id     = var.account_id
  host           = local.shop_host
  allowed_emails = var.seller_allowed_emails
}

output "media_base_url" {
  description = "wrangler.jsonc의 MEDIA_BASE_URL과 같아야 한다"
  value       = module.developer_platform_r2.media_base_url
}

output "shop_url" {
  value = "https://${local.shop_host}"
}

output "console_url" {
  value = "https://${local.console_host}"
}
