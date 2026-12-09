terraform {
  required_version = ">= 1.9"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.29"
    }
  }

  # state 위치는 아직 정해지지 않았다 (plan/README.md 7절). 정해지면 backend 블록을 추가한다.
}

# 인증은 환경 변수 CLOUDFLARE_API_TOKEN으로 받는다.
provider "cloudflare" {}
