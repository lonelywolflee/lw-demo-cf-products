/**
 * 마켓플레이스가 전시하는 Cloudflare 제품과 Use Case 패키지.
 * 실제 제품을 소개하는 자료이므로 사실만 적는다. 가격, 고객 사례, 수치를 지어내지 않는다.
 * 언어 전환을 넣을 때 strings.ts와 함께 언어별로 나눈다.
 */

export type CategoryId = "appsec-cdn" | "sase-ztna" | "network" | "developer-platform";

export type CatalogCategory = { id: CategoryId; name: string; summary: string };

export type CatalogProduct = {
  id: string;
  category: CategoryId;
  name: string;
  /** 한 문장 소개 */
  summary: string;
  /** 하는 일 세 가지 */
  points: [string, string, string];
  /** developers.cloudflare.com의 문서 경로 */
  docs: string;
  /** 이 데모 사이트가 실제로 쓰고 있는 제품이면, 어디에 쓰는지 */
  usedHere?: string;
};

export type CatalogPackage = {
  id: string;
  name: string;
  /** 한 문장 소개 */
  summary: string;
  /** 어떤 상황에 맞는지 */
  fit: string;
  /** 포함 제품. 제품 id의 순서가 곧 표시 순서다. 요청 경로는 diagrams.ts에 있다 */
  products: string[];
  /** 이 구성으로 하게 되는 일 */
  outcomes: [string, string, string];
};

export const categories: CatalogCategory[] = [
  { id: "appsec-cdn", name: "애플리케이션 보안과 성능", summary: "웹 사이트와 API 앞에서 공격을 막고 응답을 빠르게 합니다." },
  { id: "sase-ztna", name: "Zero Trust", summary: "사용자와 기기를 확인한 다음 사내 앱과 인터넷 접속을 허용합니다." },
  { id: "network", name: "네트워크", summary: "DNS부터 IP 대역 전체까지 네트워크 계층을 보호하고 연결합니다." },
  { id: "developer-platform", name: "개발자 플랫폼", summary: "서버를 운영하지 않고 코드 실행, 데이터 저장, 미디어 처리, AI 추론을 Cloudflare 네트워크에서 처리합니다." },
];

const DOCS = "https://developers.cloudflare.com";

export const products: CatalogProduct[] = [
  {
    id: "waf",
    category: "appsec-cdn",
    name: "WAF",
    summary: "SQL injection, XSS 같은 웹 공격 요청을 origin에 도달하기 전에 차단합니다.",
    points: [
      "Cloudflare 관리형 규칙과 OWASP 규칙으로 알려진 공격 패턴을 막습니다",
      "국가, 경로, 헤더를 조건으로 사용자 지정 규칙을 작성합니다",
      "차단하거나 챌린지한 요청은 보안 이벤트에 기록됩니다",
    ],
    docs: `${DOCS}/waf/`,
  },
  {
    id: "rate-limiting",
    category: "appsec-cdn",
    name: "Rate Limiting",
    summary: "같은 클라이언트의 반복 요청이 임계치를 넘으면 차단하거나 챌린지합니다.",
    points: [
      "로그인, 결제처럼 남용되기 쉬운 경로에는 임계치를 따로 설정합니다",
      "IP뿐 아니라 헤더, 쿠키, API 키 값을 기준으로 요청 수를 집계합니다",
      "WAF 규칙의 한 종류로 같은 화면에서 관리합니다",
    ],
    docs: `${DOCS}/waf/rate-limiting-rules/`,
  },
  {
    id: "ddos-protection",
    category: "appsec-cdn",
    name: "DDoS Protection",
    summary: "네트워크 계층과 HTTP 계층의 DDoS 공격을 자동으로 탐지하고 완화합니다.",
    points: [
      "공격 트래픽을 Cloudflare 네트워크의 edge에서 차단합니다",
      "관리형 규칙이 상시 동작하며 민감도와 동작을 조정할 수 있습니다",
      "공격 규모와 관계없이 추가 요금이 없습니다",
    ],
    docs: `${DOCS}/ddos-protection/`,
    usedHere: "Cloudflare를 거치는 이 사이트의 모든 요청 (따로 설정하지 않아도 기본으로 동작)",
  },
  {
    id: "bot-management",
    category: "appsec-cdn",
    name: "Bot Management",
    summary: "요청마다 bot score를 매겨 자동화된 트래픽을 구분합니다.",
    points: [
      "점수가 낮은 요청을 차단하거나 챌린지하는 규칙을 만듭니다",
      "검색 엔진처럼 확인된 봇은 따로 구분해 허용합니다",
      "스크래핑, credential stuffing, 재고 선점 같은 자동화를 줄입니다",
    ],
    docs: `${DOCS}/bots/`,
  },
  {
    id: "turnstile",
    category: "appsec-cdn",
    name: "Turnstile",
    summary: "퍼즐을 풀게 하지 않고 방문자가 사람인지 확인하는 CAPTCHA 대안입니다.",
    points: [
      "로그인, 가입, 결제 폼에 위젯으로 붙입니다",
      "위젯이 발급한 토큰을 서버에서 검증합니다",
      "Cloudflare로 프록시하지 않는 사이트에도 쓸 수 있습니다",
    ],
    docs: `${DOCS}/turnstile/`,
  },
  {
    id: "api-shield",
    category: "appsec-cdn",
    name: "API Shield",
    summary: "API 엔드포인트를 찾아내고, 스키마에 맞지 않는 요청을 막습니다.",
    points: [
      "트래픽에서 API 엔드포인트를 발견해 목록으로 보여줍니다",
      "OpenAPI 스키마를 올려 형식이 다른 요청을 차단합니다",
      "mTLS로 인증서가 있는 클라이언트만 받습니다",
    ],
    docs: `${DOCS}/api-shield/`,
  },
  {
    id: "cache",
    category: "appsec-cdn",
    name: "CDN / Cache",
    summary: "콘텐츠를 방문자와 가까운 edge에 캐시해 응답 시간과 origin 부하를 줄입니다.",
    points: [
      "Cache Rules로 경로별 캐시 여부와 기간을 정합니다",
      "Tiered Cache로 origin에 가는 요청을 더 줄입니다",
      "캐시 적중률과 절감한 대역폭을 지표로 확인합니다",
    ],
    docs: `${DOCS}/cache/`,
    usedHere: "화면 파일, 미디어 도메인의 이미지와 영상 원본, 변환된 이미지 (기본 캐시 동작)",
  },
  {
    id: "load-balancing",
    category: "appsec-cdn",
    name: "Load Balancing",
    summary: "여러 origin에 트래픽을 분산하고, 장애가 난 origin을 자동으로 제외합니다.",
    points: [
      "health check로 origin 상태를 계속 확인합니다",
      "정상인 pool로 자동 전환(failover)합니다",
      "지역, 지연 시간, 가중치 기준으로 트래픽을 배분합니다",
    ],
    docs: `${DOCS}/load-balancing/`,
  },
  {
    id: "waiting-room",
    category: "appsec-cdn",
    name: "Waiting Room",
    summary: "트래픽이 몰릴 때 방문자를 가상 대기열에 세워 origin을 보호합니다.",
    points: [
      "동시 접속자 수가 한도를 넘으면 대기열 화면을 보여줍니다",
      "예상 대기 시간을 보여주고 순서대로 입장시킵니다",
      "세일, 티켓 오픈 같은 이벤트 시간에 맞춰 예약합니다",
    ],
    docs: `${DOCS}/waiting-room/`,
  },
  {
    id: "access",
    category: "sase-ztna",
    name: "Access",
    summary: "사내 앱 앞에서 신원을 확인하고, 정책을 충족한 사용자만 접속시킵니다.",
    points: [
      "앱마다 이메일, 그룹, 국가, 기기 상태를 조건으로 정책을 설정합니다",
      "기존 IdP와 연동하거나 일회용 PIN으로 로그인합니다",
      "VPN 없이 브라우저로 사내 앱에 접속합니다",
    ],
    docs: `${DOCS}/cloudflare-one/`,
    usedHere: "파트너 관리 API와 데모 콘솔의 로그인",
  },
  {
    id: "tunnel",
    category: "sase-ztna",
    name: "Cloudflare Tunnel",
    summary: "인바운드 포트를 열지 않고 사설 네트워크의 앱을 Cloudflare에 연결합니다.",
    points: [
      "cloudflared가 아웃바운드 연결만 맺습니다",
      "공인 IP와 방화벽 예외 없이 앱을 공개하거나 Access로 보호합니다",
      "HTTP 외에 SSH, RDP 같은 프로토콜도 연결합니다",
    ],
    docs: `${DOCS}/cloudflare-one/`,
  },
  {
    id: "gateway",
    category: "sase-ztna",
    name: "Gateway",
    summary: "직원이 인터넷으로 나가는 트래픽을 DNS, 네트워크, HTTP 단계에서 검사합니다.",
    points: [
      "악성, 피싱 도메인과 정책에 어긋나는 범주를 차단합니다",
      "HTTPS 트래픽을 복호화해 업로드와 다운로드를 통제합니다",
      "사용자와 기기별 활동 로그를 남깁니다",
    ],
    docs: `${DOCS}/cloudflare-one/`,
  },
  {
    id: "browser-isolation",
    category: "sase-ztna",
    name: "Browser Isolation",
    summary: "웹 페이지를 Cloudflare의 원격 브라우저에서 실행하고 화면만 전달합니다.",
    points: [
      "페이지의 코드가 사용자 기기에서 실행되지 않습니다",
      "복사, 붙여넣기, 인쇄, 다운로드를 정책으로 막습니다",
      "위험하거나 분류되지 않은 사이트만 골라 격리합니다",
    ],
    docs: `${DOCS}/cloudflare-one/`,
  },
  {
    id: "dlp",
    category: "sase-ztna",
    name: "Data Loss Prevention",
    summary: "트래픽에서 민감한 데이터를 탐지해 외부 유출을 막습니다.",
    points: [
      "카드 번호, 주민번호 같은 패턴을 프로필로 정의합니다",
      "Gateway의 HTTP 정책에서 업로드와 다운로드를 검사합니다",
      "탐지한 건을 로그로 남겨 검토합니다",
    ],
    docs: `${DOCS}/cloudflare-one/`,
  },
  {
    id: "dns",
    category: "network",
    name: "DNS",
    summary: "도메인의 권한 DNS를 Cloudflare 네트워크에서 응답합니다.",
    points: [
      "전 세계 edge에서 질의에 응답합니다",
      "DNSSEC으로 응답을 서명합니다",
      "레코드별로 프록시 여부를 정해 다른 제품과 연결합니다",
    ],
    docs: `${DOCS}/dns/`,
    usedHere: "이 사이트의 세 호스트 이름",
  },
  {
    id: "spectrum",
    category: "network",
    name: "Spectrum",
    summary: "HTTP가 아닌 TCP, UDP 서비스도 Cloudflare로 프록시합니다.",
    points: [
      "게임, 메일, SSH 같은 서비스에 DDoS 보호를 적용합니다",
      "origin의 IP를 숨깁니다",
      "포트 단위로 애플리케이션을 등록합니다",
    ],
    docs: `${DOCS}/spectrum/`,
  },
  {
    id: "argo-smart-routing",
    category: "network",
    name: "Argo Smart Routing",
    summary: "혼잡한 경로를 피해 origin까지 더 빠른 경로로 요청을 보냅니다.",
    points: [
      "Cloudflare 네트워크의 실시간 측정 결과로 경로를 선택합니다",
      "캐시할 수 없는 동적 요청의 응답 시간을 줄입니다",
      "적용 전후의 응답 시간을 지표로 비교합니다",
    ],
    docs: `${DOCS}/argo-smart-routing/`,
  },
  {
    id: "magic-transit",
    category: "network",
    name: "Magic Transit",
    summary: "자체 IP 대역 전체를 네트워크 계층 DDoS로부터 보호합니다.",
    points: [
      "IP prefix를 Cloudflare가 BGP로 광고합니다",
      "공격 트래픽을 차단한 뒤 터널이나 전용 회선으로 전달합니다",
      "웹 외의 IP 서비스도 모두 보호합니다",
    ],
    docs: `${DOCS}/magic-transit/`,
  },
  {
    id: "magic-wan",
    category: "network",
    name: "Cloudflare WAN",
    summary: "본사, 지사, 데이터센터, 클라우드를 Cloudflare 네트워크로 연결합니다. 이전 이름은 Magic WAN입니다.",
    points: [
      "IPsec, GRE 터널이나 전용 회선으로 각 거점을 연결합니다",
      "거점 사이의 트래픽에 같은 보안 정책을 적용합니다",
      "Zero Trust 제품과 묶어 SASE 구성을 만듭니다",
    ],
    docs: `${DOCS}/cloudflare-wan/`,
  },
  {
    id: "workers",
    category: "developer-platform",
    name: "Workers",
    summary: "서버 없이 코드를 Cloudflare 네트워크 전체에서 실행합니다.",
    points: [
      "JavaScript, TypeScript, Python, Rust로 작성합니다",
      "정적 파일과 API를 하나의 Worker로 배포합니다",
      "R2, D1, KV, AI 같은 자원을 바인딩으로 연결합니다",
    ],
    docs: `${DOCS}/workers/`,
    usedHere: "이 사이트의 화면과 API",
  },
  {
    id: "r2",
    category: "developer-platform",
    name: "R2",
    summary: "egress 요금이 없는 S3 호환 객체 저장소입니다.",
    points: [
      "S3 API와 Presigned URL을 그대로 사용할 수 있습니다",
      "사용자 지정 도메인으로 공개하거나 비공개로 유지합니다",
      "라이프사이클 규칙으로 객체를 Infrequent Access로 전환합니다",
    ],
    docs: `${DOCS}/r2/`,
    usedHere: "파트너가 올린 이미지와 영상 원본",
  },
  {
    id: "images",
    category: "developer-platform",
    name: "Images",
    summary: "이미지를 저장해서 제공하는 기능과, 다른 곳에 둔 원본을 화면에 맞는 크기와 포맷으로 변환하는 기능이 있습니다. 변환만 따로 쓸 수 있습니다.",
    points: [
      "URL 옵션으로 크기, 품질, 맞춤 방식을 정합니다",
      "브라우저가 지원하면 AVIF, WebP로 제공합니다",
      "워터마크 같은 합성을 URL에서 지정합니다",
    ],
    docs: `${DOCS}/images/`,
    usedHere: "솔루션 카드와 상세 화면의 이미지",
  },
  {
    id: "stream",
    category: "developer-platform",
    name: "Stream",
    summary: "영상을 올리거나 URL에서 가져오면 인코딩, 저장, 적응형 재생, 플레이어까지 처리합니다.",
    points: [
      "네트워크 상태에 맞는 화질로 재생합니다",
      "서명 토큰으로 재생을 허용할 대상을 제한합니다",
      "국가별 시청 시간 같은 지표를 제공합니다",
    ],
    docs: `${DOCS}/stream/`,
    usedHere: "솔루션 소개 영상의 재생",
  },
  {
    id: "media-transformations",
    category: "developer-platform",
    name: "Media Transformations",
    summary: "R2 같은 곳에 둔 영상을 Stream에 올리지 않고, URL 옵션만으로 짧은 클립과 썸네일로 변환합니다.",
    points: [
      "영상의 크기를 바꾸거나 구간을 잘라 MP4 클립으로 만듭니다",
      "원하는 시점의 프레임을 이미지로 추출해 썸네일로 사용합니다",
      "입력은 100MB, 10분까지이고 클립은 60초까지 만듭니다",
    ],
    docs: `${DOCS}/stream/transform-videos/`,
    usedHere: "솔루션 카드의 썸네일과 미리보기 클립",
  },
  {
    id: "d1",
    category: "developer-platform",
    name: "D1",
    summary: "Workers에서 바로 쓰는 서버리스 SQL 데이터베이스입니다.",
    points: [
      "SQLite 문법으로 질의합니다",
      "서버 프로비저닝 없이 데이터베이스를 만듭니다",
      "특정 시점으로 되돌리는 Time Travel을 지원합니다",
    ],
    docs: `${DOCS}/d1/`,
  },
  {
    id: "kv",
    category: "developer-platform",
    name: "Workers KV",
    summary: "읽기가 빠른 전역 key-value 저장소입니다.",
    points: [
      "설정, 기능 플래그, 세션처럼 읽기가 많은 데이터에 적합합니다",
      "값을 edge에 캐시해 가까운 곳에서 읽습니다",
      "키마다 만료 시간을 지정할 수 있습니다",
    ],
    docs: `${DOCS}/kv/`,
  },
  {
    id: "durable-objects",
    category: "developer-platform",
    name: "Durable Objects",
    summary: "상태를 가진 객체 하나가 요청을 순서대로 처리해 일관성을 지킵니다.",
    points: [
      "객체마다 자체 저장소를 갖습니다",
      "채팅방, 문서 편집, 한정 수량 판매처럼 조율이 필요한 곳에 사용합니다",
      "WebSocket 연결을 유지합니다",
    ],
    docs: `${DOCS}/durable-objects/`,
  },
  {
    id: "queues",
    category: "developer-platform",
    name: "Queues",
    summary: "작업을 메시지로 전달해 요청 처리와 분리합니다.",
    points: [
      "Worker가 메시지를 보내고 다른 Worker가 묶음으로 받습니다",
      "실패한 메시지를 다시 시도합니다",
      "알림, 후처리, 외부 연동을 응답 시간과 분리합니다",
    ],
    docs: `${DOCS}/queues/`,
  },
  {
    id: "workers-ai",
    category: "developer-platform",
    name: "Workers AI",
    summary: "Cloudflare 네트워크의 GPU에서 AI 모델을 서버리스로 실행합니다.",
    points: [
      "텍스트 생성, 임베딩, 이미지, 음성 모델 중에서 선택합니다",
      "Worker에서 바인딩으로 호출합니다",
      "GPU를 직접 운영하지 않고 사용량만큼만 비용을 냅니다",
    ],
    docs: `${DOCS}/workers-ai/`,
  },
  {
    id: "ai-gateway",
    category: "developer-platform",
    name: "AI Gateway",
    summary: "여러 AI 모델 호출을 한 곳에서 모니터링하고 관리합니다.",
    points: [
      "요청 수, 토큰, 비용, 오류를 한 화면에서 봅니다",
      "같은 요청의 응답을 캐시합니다",
      "속도 제한과 대체 모델(fallback)을 설정합니다",
    ],
    docs: `${DOCS}/ai-gateway/`,
  },
  {
    id: "vectorize",
    category: "developer-platform",
    name: "Vectorize",
    summary: "임베딩을 저장하고 유사도로 검색하는 벡터 데이터베이스입니다.",
    points: [
      "의미 기반 검색과 추천 기능에 사용합니다",
      "Workers AI의 임베딩 모델과 함께 씁니다",
      "검색 결과를 모델에 전달해 RAG를 구현합니다",
    ],
    docs: `${DOCS}/vectorize/`,
  },
  {
    id: "workers-for-platforms",
    category: "developer-platform",
    name: "Workers for Platforms",
    summary: "고객이나 AI가 작성한 코드를 고객별로 격리된 Worker에서 실행하는 멀티테넌트 플랫폼을 만듭니다.",
    points: [
      "dispatch namespace 하나에 고객의 Worker를 모아 두고 이름으로 호출합니다",
      "dynamic dispatch Worker가 호스트 이름이나 경로로 고객의 Worker를 골라 호출합니다",
      "고객별 CPU 시간과 subrequest 한도를 설정하고, outbound Worker로 외부 호출을 통제합니다",
    ],
    docs: `${DOCS}/cloudflare-for-platforms/workers-for-platforms/`,
  },
  {
    id: "basin-pipelines",
    category: "developer-platform",
    name: "Basin Pipelines",
    summary: "이벤트를 받아 SQL로 변환한 뒤 R2에 Iceberg 테이블이나 파일로 적재합니다.",
    points: [
      "HTTP 엔드포인트나 Worker 바인딩으로 이벤트를 받습니다",
      "수집 시점에 SQL로 검증, 필터링, 변환합니다",
      "Iceberg 테이블 또는 Parquet, JSON 파일로 R2에 기록합니다",
    ],
    docs: `${DOCS}/basin-pipelines/`,
  },
  {
    id: "basin-catalog",
    category: "developer-platform",
    name: "Basin Catalog",
    summary: "R2 버킷의 데이터를 Apache Iceberg 테이블로 관리하는 카탈로그입니다.",
    points: [
      "Iceberg REST catalog를 제공해 호환되는 외부 쿼리 엔진이 연결합니다",
      "compaction과 snapshot 만료 같은 테이블 유지보수를 자동으로 합니다",
      "catalog, namespace, table 단위로 접근 권한을 부여합니다",
    ],
    docs: `${DOCS}/basin-catalog/`,
  },
  {
    id: "basin-sql",
    category: "developer-platform",
    name: "Basin SQL",
    summary: "Basin Catalog의 테이블을 쿼리 클러스터 없이 SQL로 분석합니다.",
    points: [
      "Cloudflare 네트워크에서 분산 OLAP 쿼리를 실행합니다",
      "쿼리 클러스터를 만들거나 운영하지 않습니다",
      "R2에 있는 테이블을 egress 요금 없이 읽습니다",
    ],
    docs: `${DOCS}/basin-sql/`,
  },
];

export const packages: CatalogPackage[] = [
  {
    id: "media-delivery",
    name: "미디어 전송",
    summary: "이미지와 영상을 한 번 올리고, 화면마다 맞는 형태로 내보냅니다.",
    fit: "상품 이미지, 강의 영상, 사용자 업로드처럼 미디어가 많은 서비스",
    products: ["r2", "images", "stream", "media-transformations", "cache"],
    outcomes: [
      "원본은 R2에 하나만 두고 egress 요금 없이 제공합니다",
      "이미지를 요청한 화면의 크기와 포맷으로 변환합니다",
      "영상을 인코딩해 네트워크 상태에 맞는 화질로 재생합니다",
    ],
  },
  {
    id: "web-app-protection",
    name: "웹 애플리케이션 보호",
    summary: "웹 사이트 앞에서 공격, 봇, 과도한 요청을 차단합니다.",
    fit: "로그인과 결제가 있는 공개 웹 서비스",
    products: ["waf", "ddos-protection", "bot-management", "rate-limiting", "turnstile"],
    outcomes: [
      "SQL injection, XSS 요청을 origin에 도달하기 전에 차단합니다",
      "자동화된 로그인 시도와 스크래핑을 구분해 막습니다",
      "DDoS 공격을 edge에서 자동으로 완화합니다",
    ],
  },
  {
    id: "api-protection",
    name: "API 보호",
    summary: "어떤 API가 열려 있는지 파악하고, 스키마에 맞는 요청만 받습니다.",
    fit: "모바일 앱과 파트너에게 API를 제공하는 서비스",
    products: ["api-shield", "waf", "rate-limiting", "bot-management"],
    outcomes: [
      "문서화되지 않은 엔드포인트를 트래픽에서 탐지합니다",
      "스키마에 맞지 않는 요청을 차단합니다",
      "클라이언트별 호출량을 제한합니다",
    ],
  },
  {
    id: "zero-trust-access",
    name: "Zero Trust 원격 접속",
    summary: "VPN 없이, 확인된 사용자와 기기만 사내 앱에 접속하게 합니다.",
    fit: "재택과 외부 협력사가 사내 시스템에 접속하는 조직",
    products: ["access", "tunnel", "gateway", "browser-isolation"],
    outcomes: [
      "앱마다 누가 들어올 수 있는지 정책으로 정합니다",
      "사내 앱을 인터넷에 직접 노출하지 않습니다",
      "직원의 인터넷 사용에서 악성 사이트를 차단합니다",
    ],
  },
  {
    id: "global-performance",
    name: "글로벌 성능과 가용성",
    summary: "어느 지역에서든 빠르게 응답하고, origin 장애에도 서비스를 이어갑니다.",
    fit: "여러 지역에 사용자가 있거나 이벤트 트래픽이 몰리는 서비스",
    products: ["cache", "load-balancing", "argo-smart-routing", "waiting-room", "dns"],
    outcomes: [
      "콘텐츠를 방문자와 가까운 edge에서 응답합니다",
      "origin 하나에 장애가 나면 다른 origin으로 전환합니다",
      "트래픽이 몰리면 대기열로 origin을 보호합니다",
    ],
  },
  {
    id: "ai-application",
    name: "AI 애플리케이션",
    summary: "모델 실행, 검색, 관측까지 AI 기능에 필요한 것을 서버 없이 구성합니다.",
    fit: "검색, 요약, 챗봇 같은 AI 기능을 서비스에 넣으려는 팀",
    products: ["workers", "workers-ai", "vectorize", "ai-gateway"],
    outcomes: [
      "GPU를 운영하지 않고 모델을 호출합니다",
      "문서를 임베딩해 의미 기반으로 검색합니다",
      "모델 호출의 비용과 오류를 한 곳에서 봅니다",
    ],
  },
  {
    id: "serverless-fullstack",
    name: "서버리스 풀스택",
    summary: "화면, API, 데이터베이스, 비동기 작업을 서버 없이 한 플랫폼에 올립니다.",
    fit: "인프라 운영 없이 새 서비스를 빠르게 내놓으려는 팀",
    products: ["workers", "d1", "kv", "durable-objects", "queues"],
    outcomes: [
      "정적 화면과 API를 하나의 Worker로 배포합니다",
      "관계형 데이터는 D1에, 설정과 세션은 KV에 저장합니다",
      "오래 걸리는 작업은 Queues로 전달해 응답과 분리합니다",
    ],
  },
  {
    id: "network-protection",
    name: "네트워크 보호와 연결",
    summary: "웹이 아닌 서비스와 IP 대역 전체를 보호하고, 거점을 하나의 네트워크로 연결합니다.",
    fit: "자체 IP 대역, 데이터센터, 여러 지사를 운영하는 조직",
    products: ["magic-transit", "magic-wan", "spectrum", "dns"],
    outcomes: [
      "네트워크 계층 DDoS를 Cloudflare에서 차단한 뒤 전달받습니다",
      "TCP, UDP 서비스의 origin IP를 숨깁니다",
      "지사와 데이터센터 사이의 트래픽을 Cloudflare 네트워크로 보냅니다",
    ],
  },
  {
    id: "data-platform",
    name: "데이터 플랫폼 (Basin)",
    summary: "이벤트 수집, Iceberg 테이블 관리, SQL 분석을 R2 위에서 서버 없이 구성합니다.",
    fit: "로그와 이벤트를 모아 분석하려는데 스트리밍 인프라와 쿼리 클러스터를 운영하고 싶지 않은 팀",
    products: ["basin-pipelines", "basin-catalog", "basin-sql", "r2"],
    outcomes: [
      "앱과 Worker가 보낸 이벤트를 SQL로 변환해 Iceberg 테이블로 적재합니다",
      "적재한 테이블을 Basin SQL로 바로 조회합니다",
      "같은 테이블을 호환되는 외부 쿼리 엔진에서도 읽습니다",
    ],
  },
  {
    id: "multi-tenant-platform",
    name: "고객 코드를 실행하는 플랫폼",
    summary: "고객이 작성한 코드를 고객별로 격리해 실행하는 서비스를 만듭니다.",
    fit: "고객에게 확장 기능, 사이트 빌더, AI가 생성한 앱의 실행 환경을 제공하려는 SaaS",
    products: ["workers-for-platforms", "workers", "d1", "kv", "r2"],
    outcomes: [
      "고객마다 격리된 Worker에서 코드를 실행합니다",
      "요금제에 따라 고객별 CPU 시간과 subrequest 한도를 다르게 설정합니다",
      "고객 코드가 외부로 보내는 요청을 차단하거나 기록합니다",
    ],
  },
];

const productById = new Map(products.map((p) => [p.id, p]));
const packageById = new Map(packages.map((p) => [p.id, p]));

export const findProduct = (id: string) => productById.get(id);
export const findPackage = (id: string) => packageById.get(id);
export const productsOf = (pkg: CatalogPackage): CatalogProduct[] =>
  pkg.products.map((id) => productById.get(id)).filter((p): p is CatalogProduct => p !== undefined);
export const packagesWith = (productId: string): CatalogPackage[] => packages.filter((p) => p.products.includes(productId));
export const categoryName = (id: CategoryId): string => categories.find((c) => c.id === id)?.name ?? id;
