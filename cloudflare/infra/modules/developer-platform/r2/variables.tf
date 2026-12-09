variable "account_id" {
  type = string
}

variable "zone_id" {
  type = string
}

variable "bucket_name" {
  type        = string
  description = "wrangler.jsonc의 r2_buckets.bucket_name과 같아야 한다"
}

variable "custom_domain" {
  type        = string
  description = "버킷을 공개할 도메인. zone_id의 zone에 속해야 한다"
}

variable "private_bucket_name" {
  type        = string
  description = "비공개 버킷 이름. wrangler.jsonc의 PRIVATE 바인딩과 같아야 한다"
}

variable "upload_origins" {
  type        = list(string)
  description = "Presigned URL로 직접 업로드할 수 있는 origin (shop의 주소)"
}

variable "ia_after_days" {
  type        = number
  default     = 30
  description = "비공개 버킷의 영상 원본을 Infrequent Access로 옮기기까지의 일수"
}
