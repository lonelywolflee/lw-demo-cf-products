/**
 * console이 화면을 구성할 때 읽는 feature 목록.
 * plan/features/<category>.md의 1차 범위와 일치해야 한다.
 */

export type CategoryId = "appsec-cdn" | "sase-ztna" | "network" | "developer-platform";

export type Category = { id: CategoryId; name: string };

export const categories: Category[] = [
  { id: "appsec-cdn", name: "AppSec / CDN" },
  { id: "sase-ztna", name: "SASE / ZTNA" },
  { id: "network", name: "Network" },
  { id: "developer-platform", name: "Developer Platform" },
];

export type Feature = {
  category: CategoryId;
  id: string;
  product: string;
  summary: string;
  /** 실제 계정에 구성하는지, 설명과 모의 데이터로 보여주는지 */
  implementation: "real" | "mock";
  /** console에 패널이 구현되어 있는지 */
  status: "ready" | "planned";
  /** dash.cloudflare.com의 `?to=` 딥링크 경로 */
  dashboardPath?: string;
};

const f = (
  category: CategoryId,
  id: string,
  product: string,
  summary: string,
  extra: Partial<Pick<Feature, "implementation" | "status" | "dashboardPath">> = {},
): Feature => ({ category, id, product, summary, implementation: "real", status: "planned", ...extra });

export const features: Feature[] = [
  f("appsec-cdn", "waf-managed-rules", "WAF Managed Rules", "SQLi, XSS 요청을 차단하고 이벤트를 기록합니다"),
  f("appsec-cdn", "waf-custom-rules", "WAF Custom Rules", "국가, 경로, 헤더 조건으로 관리자 경로를 차단합니다"),
  f("appsec-cdn", "rate-limiting", "Rate Limiting Rules", "로그인 반복 시도가 임계치를 넘으면 차단합니다"),
  f("appsec-cdn", "bot-management", "Bot Management", "자동화 도구의 요청을 bot score로 식별해 차단합니다"),
  f("appsec-cdn", "turnstile", "Turnstile", "로그인과 결제에서 사람과 스크립트 요청을 구분합니다"),
  f("appsec-cdn", "api-shield", "API Shield", "스키마에 맞지 않는 API 요청을 차단합니다"),
  f("appsec-cdn", "cache", "Cache Rules, Tiered Cache", "솔루션 목록의 캐시 적중률과 응답 시간을 보여줍니다"),

  f("sase-ztna", "access-console", "Access (console)", "이 콘솔을 일회용 PIN 로그인으로 보호합니다"),
  f("sase-ztna", "access-admin", "Access (마켓플레이스 파트너 관리)", "정책을 통과한 사용자만 마켓플레이스의 파트너 관리 기능을 사용합니다"),
  f("sase-ztna", "tunnel", "Cloudflare Tunnel", "공인 IP가 없는 내부 시스템을 Tunnel로 연결합니다"),
  f("sase-ztna", "gateway-dns", "Gateway DNS 정책", "악성 도메인과 금지 카테고리 조회를 차단합니다"),

  f("network", "dns", "Authoritative DNS, DNSSEC", "마켓플레이스 도메인의 응답 속도와 DNSSEC 서명을 보여줍니다"),
  f("network", "spectrum", "Spectrum", "HTTP가 아닌 TCP 서비스를 Cloudflare로 프록시합니다"),
  f("network", "magic-transit", "Magic Transit", "자체 IP 대역 전체를 L3 DDoS로부터 보호하는 구조를 설명합니다", {
    implementation: "mock",
  }),

  f("developer-platform", "r2", "R2", "솔루션 이미지와 영상 원본을 저장하고 egress 비용 없이 제공합니다", {
    status: "ready",
    dashboardPath: "/:account/r2/overview",
  }),
  f("developer-platform", "images", "Images", "원본 이미지 하나를 화면에 맞는 크기와 포맷으로 변환해 제공합니다", {
    status: "ready",
    dashboardPath: "/:account/images/transformations",
  }),
  f("developer-platform", "stream", "Stream", "올린 영상을 자동 인코딩해 네트워크 상태에 맞는 화질로 재생합니다", {
    status: "ready",
    dashboardPath: "/:account/stream/videos",
  }),
  f(
    "developer-platform",
    "media-transformations",
    "Media Transformations",
    "R2의 원본 영상에서 썸네일과 미리보기 클립을 URL만으로 만듭니다",
    { status: "ready", dashboardPath: "/:account/stream/video-transformations" },
  ),
  f("developer-platform", "workers", "Workers, Static Assets", "마켓플레이스 UI와 API를 전 세계 edge에서 실행합니다"),
  f("developer-platform", "d1", "D1", "상품, 주문 데이터를 저장하고 조회합니다"),
  f("developer-platform", "kv", "Workers KV", "세션과 기능 플래그를 저장합니다"),
  f("developer-platform", "durable-objects", "Durable Objects", "장바구니와 한정 수량 재고를 일관되게 처리합니다"),
  f("developer-platform", "containers", "Containers", "레거시 재고 관리 서비스를 컨테이너로 실행합니다"),
  f("developer-platform", "workers-ai", "Workers AI", "상품 설명 생성과 리뷰 요약을 edge에서 실행합니다"),
  f("developer-platform", "observability", "Workers Logs, Analytics Engine", "요청 로그와 사용자 정의 지표를 수집합니다"),
];

export const featureKey = (feature: Pick<Feature, "category" | "id">) => `${feature.category}/${feature.id}`;

export const dashboardUrl = (path: string) => `https://dash.cloudflare.com/?to=${path}`;
