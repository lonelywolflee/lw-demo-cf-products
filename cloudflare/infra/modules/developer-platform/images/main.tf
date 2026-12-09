# developer-platform/images, developer-platform/media-transformations:
# zone에서 /cdn-cgi/image/ 와 /cdn-cgi/media/ 변환 URL을 켠다.
# 같은 zone의 원본만 허용하는 기본값을 쓴다. R2 사용자 지정 도메인이 같은 zone에 있으므로 충분하다.

terraform {
  required_providers {
    cloudflare = {
      source = "cloudflare/cloudflare"
    }
  }
}

resource "cloudflare_zone_setting" "transformations" {
  zone_id    = var.zone_id
  setting_id = "transformations"
  value      = "on"
}
