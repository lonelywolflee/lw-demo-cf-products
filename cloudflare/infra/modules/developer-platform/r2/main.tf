# developer-platform/r2: 솔루션 미디어 원본을 저장하는 버킷과 공개용 사용자 지정 도메인.

terraform {
  required_providers {
    cloudflare = {
      source = "cloudflare/cloudflare"
    }
  }
}

resource "cloudflare_r2_bucket" "media" {
  account_id = var.account_id
  name       = var.bucket_name
  location   = "apac"

  # API가 위치를 대문자("APAC")로 돌려주어 매번 변경으로 보이므로 비교에서 뺀다.
  lifecycle {
    ignore_changes = [location]
  }
}

resource "cloudflare_r2_custom_domain" "media" {
  account_id  = var.account_id
  zone_id     = var.zone_id
  bucket_name = cloudflare_r2_bucket.media.name
  domain      = var.custom_domain
  enabled     = true
  min_tls     = "1.2"
}

# 서명 재생 영상의 원본과 솔루션 정보를 두는 버킷. 사용자 지정 도메인이 없으므로
# Worker 바인딩과 Presigned URL로만 접근할 수 있다.
resource "cloudflare_r2_bucket" "private" {
  account_id = var.account_id
  name       = var.private_bucket_name
  location   = "apac"

  # API가 위치를 대문자("APAC")로 돌려주어 매번 변경으로 보이므로 비교에서 뺀다.
  lifecycle {
    ignore_changes = [location]
  }
}

# 브라우저가 Presigned URL로 직접 올릴 수 있게 shop의 origin에만 PUT을 허용한다.
resource "cloudflare_r2_bucket_cors" "upload" {
  for_each = {
    media   = cloudflare_r2_bucket.media.name
    private = cloudflare_r2_bucket.private.name
  }

  account_id  = var.account_id
  bucket_name = each.value
  rules = [{
    id = "shop-direct-upload"
    allowed = {
      methods = ["PUT"]
      origins = var.upload_origins
      headers = ["content-type"]
    }
    max_age_seconds = 3600
  }]
}

# 비공개 버킷의 영상 원본은 Stream이 한 번 가져간 뒤로 거의 읽히지 않으므로 Infrequent Access로 옮긴다.
# 공개 버킷의 원본은 Media Transformations가 계속 읽으므로 옮기지 않는다 (IA는 읽을 때 비용이 붙는다).
resource "cloudflare_r2_bucket_lifecycle" "private" {
  account_id  = var.account_id
  bucket_name = cloudflare_r2_bucket.private.name
  rules = [
    # API가 돌려주는 순서(id 순)와 같게 적는다. 순서가 다르면 매번 변경으로 보인다.
    {
      id         = "abort-incomplete-multipart"
      enabled    = true
      conditions = { prefix = "" }
      abort_multipart_uploads_transition = {
        condition = { type = "Age", max_age = 86400 }
      }
    },
    {
      id         = "video-originals-to-ia"
      enabled    = true
      conditions = { prefix = "videos/" }
      storage_class_transitions = [{
        condition     = { type = "Age", max_age = var.ia_after_days * 86400 }
        storage_class = "InfrequentAccess"
      }]
    },
  ]
}
