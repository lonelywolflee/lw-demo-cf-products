output "media_base_url" {
  value = "https://${cloudflare_r2_custom_domain.media.domain}"
}
