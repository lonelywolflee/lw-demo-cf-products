/**
 * "사이트 구성" 화면의 내용: 이 데모 사이트가 실제로 쓰는 Cloudflare 제품과 요청 경로.
 * 코드(backend/shop-api, backend/console-api), wrangler.jsonc, infra/의 Terraform에 있는 것과,
 * Cloudflare를 거치는 호스트 이름에 따로 설정하지 않아도 동작하는 것(DDoS Protection, CDN 캐시)만 적는다.
 * 구성을 바꾸면 이 파일도 함께 고친다. 적용하지 않은 제품을 그리지 않는다.
 */
import { cf, cfOne, out, row, type FlowRow } from "./diagrams.ts";

export type ArchNode = {
  /** 구성도에서 이 상자를 가리키는 이름. 경로(trace)가 이 값을 쓴다 */
  key: string;
  /** catalog.ts의 제품 id */
  productId: string;
  /** 실제 자원 이름이나 주소 */
  resource: string;
  /** 이 사이트에서 맡은 일 */
  role: string;
  /** 모든 요청이 거치는 것. 경로마다 선을 그리지 않고, 어느 경로를 골라도 켜 둔다 */
  always?: true;
};

export type ArchTier = { name: string; note: string; nodes: ArchNode[] };

export type ArchActor = { key: string; name: string; does: string };

export const actors: ArchActor[] = [
  { key: "visitor", name: "방문자", does: "제품, 패키지, 파트너 솔루션을 봅니다" },
  { key: "partner", name: "파트너", does: "로그인한 뒤 솔루션의 이미지와 영상을 올립니다" },
  { key: "operator", name: "운영자", does: "데모 콘솔에서 버킷과 영상의 상태를 봅니다" },
];

export const zone = "lonelywolf.pro";

export const tiers: ArchTier[] = [
  {
    name: "입구",
    note: "요청이 가장 먼저 도착하는 곳",
    nodes: [
      {
        key: "dns",
        productId: "dns",
        resource: "lonelywolf.pro",
        role: "cf-demo-shop, cf-demo-media, cf-demo-console 세 호스트 이름을 Cloudflare로 연결합니다. 이 조회 없이는 사이트에 접속할 수 없습니다",
        always: true,
      },
      {
        key: "ddos",
        productId: "ddos-protection",
        resource: "기본 동작 · 세 호스트 이름 전체",
        role: "이 사이트로 오는 모든 요청에서 DDoS 공격을 탐지하고 막습니다. 따로 설정한 것은 없습니다",
        always: true,
      },
    ],
  },
  {
    name: "통과",
    note: "통과시킬 요청과 바로 응답할 요청을 구분하는 곳",
    nodes: [
      {
        key: "access",
        productId: "access",
        resource: "cf-demo-shop/api/seller/* · cf-demo-console 전체",
        role: "일회용 PIN으로 로그인한, 허용 목록의 이메일만 통과시킵니다",
      },
      {
        key: "cache",
        productId: "cache",
        resource: "기본 캐시 동작",
        role: "화면 파일, 이미지와 영상 원본, 변환된 이미지를 edge에 캐시해 같은 요청에 바로 응답합니다",
      },
    ],
  },
  {
    name: "실행",
    note: "화면과 API를 처리하는 코드",
    nodes: [
      { key: "worker-shop", productId: "workers", resource: "cf-demo-shop", role: "지금 보고 있는 화면(정적 파일)과 /api를 Worker 하나로 제공합니다" },
      { key: "worker-console", productId: "workers", resource: "cf-demo-console", role: "데모 콘솔의 화면과, 버킷과 영상 상태를 조회하는 API를 제공합니다" },
    ],
  },
  {
    name: "미디어",
    note: "이미지와 영상을 변환하고 재생하는 곳",
    nodes: [
      { key: "images", productId: "images", resource: "/cdn-cgi/image/", role: "R2의 원본 이미지를 화면 크기에 맞춰 변환합니다" },
      { key: "media", productId: "media-transformations", resource: "/cdn-cgi/media/", role: "R2의 공개 영상에서 썸네일과 4초짜리 미리보기 클립을 만듭니다" },
      { key: "stream", productId: "stream", resource: "STREAM 바인딩", role: "영상을 가져가 인코딩하고, 서명 토큰이 있는 요청에만 재생을 허용합니다" },
    ],
  },
  {
    name: "저장",
    note: "원본 파일과 솔루션 정보를 두는 버킷",
    nodes: [
      { key: "r2-media", productId: "r2", resource: "cf-demo-media", role: "공개 버킷입니다. 이미지와 공개 영상의 원본을 cf-demo-media.lonelywolf.pro로 제공합니다" },
      { key: "r2-private", productId: "r2", resource: "cf-demo-private", role: "비공개 버킷입니다. 솔루션 정보(JSON)와 서명 재생 영상의 원본을 둡니다. 공개 주소가 없습니다" },
    ],
  },
];

/** 구성도 위에 그리는 선 하나. 순서가 곧 번호다. one이면 데이터를 넘기기만 하는 한 방향 선이다 */
export type TraceEdge = { from: string; to: string; one?: boolean };
const both = (from: string, to: string): TraceEdge => ({ from, to });
const one = (from: string, to: string): TraceEdge => ({ from, to, one: true });

export type Scenario = {
  /** 구성도의 선택 버튼에 쓰는 짧은 이름 */
  short: string;
  /** 구성도에서 이 경로가 지나가는 상자들 */
  trace: TraceEdge[];
  title: string;
  lead: string;
  rows: FlowRow[];
  /** 순서대로 일어나는 일 */
  steps: string[];
};

export const scenarios: Scenario[] = [
  {
    short: "화면과 목록",
    trace: [both("visitor", "cache"), both("cache", "worker-shop"), both("worker-shop", "r2-private")],
    title: "화면을 열고 솔루션 목록을 받는다",
    lead: "방문자의 요청은 모두 Worker 하나가 처리하며, 별도의 웹 서버나 데이터베이스 서버는 없습니다.",
    rows: [
      row(
        "화면",
        out("방문자|cf-demo-shop.lonelywolf.pro"),
        cf(["ddos-protection", "모든 요청에 기본 동작"]),
        cf(["cache", "캐시된 화면 파일은 바로 응답"]),
        cf(["workers", "빌드한 React 화면을 정적 파일로 응답"]),
      ),
      row("솔루션 목록", out("방문자|GET /api/products"), cf(["workers", "API 처리"]), cf(["r2", "cf-demo-private의 솔루션 정보"])),
    ],
    steps: [
      "어느 경로든 요청은 먼저 DNS로 호스트 이름을 찾고 DDoS Protection을 거칩니다. 그림에서는 두 상자를 항상 켜 두고 선은 그리지 않았습니다.",
      "브라우저가 cf-demo-shop.lonelywolf.pro를 열면 Worker가 정적 파일로 응답합니다. 한 번 응답한 화면 파일은 CDN 캐시가 바로 응답합니다.",
      "화면이 /api/products를 호출하면 같은 Worker가 비공개 버킷에서 솔루션 정보(JSON)를 읽어 응답합니다.",
      "/api와 /media 경로만 Worker 코드가 실행되고, 나머지 경로는 정적 파일이 바로 응답합니다.",
    ],
  },
  {
    short: "파트너 등록",
    trace: [both("partner", "access"), both("access", "worker-shop"), one("worker-shop", "r2-media"), one("worker-shop", "r2-private"), one("worker-shop", "stream"), both("stream", "r2-media")],
    title: "파트너가 로그인하고 솔루션을 등록한다",
    lead: "쓰기 API는 /api/seller/* 아래에만 있고, 이 경로 전체를 Access가 보호합니다.",
    rows: [
      row("로그인", out("파트너|/api/seller/* 요청"), cf(["access", "일회용 PIN 확인"]), cf(["workers", "로그인한 이메일을 헤더로 받음"])),
      row(
        "업로드",
        out("파트너|이미지와 영상"),
        cfOne(["access", "로그인한 요청만 통과"]),
        cfOne(["workers", "형식과 크기 검사"]),
        cfOne(["r2", "공개 또는 비공개 버킷에 저장"]),
      ),
      row("영상 등록", cfOne(["workers", "원본 주소를 Stream에 전달"]), cfOne(["stream", "영상을 가져가 인코딩"]), cf(["r2", "원본 영상"])),
    ],
    steps: [
      "파트너 관리 화면이 /api/seller/session을 호출하면 Access가 로그인 화면으로 보냅니다. 메일로 받은 일회용 PIN을 입력하면 통과합니다.",
      "이미지는 공개 버킷에, 솔루션 정보는 비공개 버킷에 저장합니다. 영상은 재생 방식에 따라 한 곳에만 저장합니다. 누구나 재생하는 영상은 공개 버킷에, 서명 재생을 켰거나 재생 국가를 제한한 영상은 비공개 버킷에 둡니다.",
      "R2 API 키를 설정한 환경에서는 Worker가 Presigned URL을 발급해 브라우저가 R2에 직접 올리고, 없으면 Worker를 거쳐 올립니다.",
      "Worker가 원본의 주소를 Stream에 전달하면 Stream이 그 주소에서 영상을 가져가 인코딩합니다. 비공개 원본은 일회용 주소로 제공하고, 인코딩이 끝나면 그 주소를 폐기합니다.",
    ],
  },
  {
    short: "이미지와 미리보기",
    trace: [both("visitor", "cache"), both("cache", "images"), both("images", "r2-media"), both("cache", "media"), both("media", "r2-media")],
    title: "이미지와 영상 미리보기를 화면에 맞게 받는다",
    lead: "원본은 R2에 하나만 있고, 크기별 파일을 미리 만들어 두지 않습니다.",
    rows: [
      row(
        "이미지",
        out("방문자|/cdn-cgi/image/width=…"),
        cf(["cache", "변환 결과를 캐시"]),
        cf(["images", "요청한 폭으로 변환"]),
        cf(["r2", "cf-demo-media의 원본 이미지"]),
      ),
      row(
        "미리보기",
        out("방문자|카드에 마우스를 올림"),
        cf(["cache", "변환 결과를 캐시"]),
        cf(["media-transformations", "프레임 한 장, 4초 클립"]),
        cf(["r2", "cf-demo-media의 원본 영상"]),
      ),
    ],
    steps: [
      "솔루션 카드와 상세 화면의 이미지는 주소에 폭을 넣어 요청합니다. Images가 공개 버킷의 원본을 읽어 그 크기로 변환합니다.",
      "변환 결과는 CDN 캐시에 남아, 같은 크기를 다시 요청하면 변환 없이 바로 응답합니다.",
      "영상이 있는 카드는 Media Transformations가 원본 영상에서 추출한 프레임 한 장을 썸네일로 사용합니다.",
      "카드에 마우스를 올리면 같은 원본에서 만든 소리 없는 4초 클립이 재생됩니다. 서명 재생 영상은 원본이 비공개라 미리보기가 없습니다.",
    ],
  },
  {
    short: "영상 재생",
    trace: [both("visitor", "worker-shop"), both("worker-shop", "stream"), both("visitor", "stream")],
    title: "허용한 시청자에게만 영상을 재생한다",
    lead: "영상은 Stream이 재생하고, 재생 허용 여부는 Worker가 판단합니다.",
    rows: [
      row(
        "재생 정보",
        out("방문자|GET /api/products/:id"),
        cf(["workers", "요청 국가 확인, 토큰 발급"]),
        cf(["stream", "영상 상태 조회, 서명 토큰 생성"]),
      ),
      row("재생", out("방문자|Stream 플레이어"), cf(["stream", "토큰을 확인하고 화질에 맞춰 전송"])),
    ],
    steps: [
      "상세 화면을 열면 Worker가 Cloudflare가 판별한 요청 국가를 확인합니다. 허용하지 않은 국가면 토큰을 발급하지 않습니다.",
      "허용한 국가면 Stream 바인딩으로 10분 동안 유효한 서명 토큰을 만들어 플레이어 주소에 넣어 반환합니다.",
      "토큰에도 같은 국가 규칙이 들어 있어, 토큰이 다른 나라로 전달되어도 Stream이 재생을 막습니다.",
      "서명 재생으로 지정하지 않은 영상은 토큰 없이 Stream 플레이어로 재생합니다.",
    ],
  },
  {
    short: "데모 콘솔",
    trace: [both("operator", "access"), both("access", "worker-console"), both("worker-console", "r2-media"), both("worker-console", "r2-private"), both("worker-console", "stream")],
    title: "운영자가 데모 콘솔에서 상태를 본다",
    lead: "콘솔에는 버킷을 바꾸는 API가 있어서, 호스트 전체를 Access 뒤에 두었습니다.",
    rows: [
      row(
        "콘솔",
        out("운영자|cf-demo-console.lonelywolf.pro"),
        cf(["access", "호스트 전체를 보호"]),
        cf(["workers", "콘솔 화면과 API"]),
        cf(["r2", "버킷 요약, storage class 변경"], ["stream", "영상 목록과 시청 지표"]),
      ),
    ],
    steps: [
      "콘솔의 모든 경로가 Access 뒤에 있어, 로그인하지 않으면 화면도 API도 열리지 않습니다.",
      "콘솔의 Worker는 shop과 같은 두 버킷과 Stream을 바인딩으로 읽어 버킷 요약과 영상 목록을 보여줍니다.",
      "두 Worker 모두 workers.dev 주소를 꺼 두어, Access를 거치지 않는 경로가 없습니다.",
    ],
  },
];

export type Definition = { what: string; where: string };

/** 구성이 어디에 적혀 있는지. dashboard에서 손으로 바꾼 설정이 없다는 것을 보여준다. */
export const definitions: Definition[] = [
  { what: "R2 버킷 두 개, 공개 버킷의 사용자 지정 도메인, CORS, 라이프사이클 규칙", where: "infra/modules/developer-platform/r2" },
  { what: "zone의 이미지, 영상 변환 설정", where: "infra/modules/developer-platform/images" },
  { what: "/api/seller/*의 Access 애플리케이션과 정책", where: "infra/modules/sase-ztna/access-admin" },
  { what: "콘솔의 Access 애플리케이션과 정책", where: "infra/modules/sase-ztna/access-console" },
  { what: "Worker의 호스트 이름과 R2, Stream 바인딩", where: "backend/shop-api/wrangler.jsonc · backend/console-api/wrangler.jsonc" },
  { what: "DDoS Protection과 CDN 캐시", where: "기본 동작 (설정 없음)" },
];
