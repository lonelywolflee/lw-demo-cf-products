/**
 * 패키지와 제품의 개념도. 요청이 실제로 지나가는 경로를 단순화해서 그린다.
 * 한 줄(row)은 왼쪽에서 오른쪽으로 읽고, Cloudflare 안의 단계는 한 상자로 묶여 보인다.
 * 한 단계에 노드가 여럿이면 같은 자리에서 함께 동작하거나 갈라지는 대상이다.
 * 실제 제품을 소개하는 자료이므로 없는 동작을 그리지 않는다.
 */
import { findProduct } from "./catalog.ts";

export type FlowNode = { label: string; does?: string; productId?: string };
export type FlowStep = { cf: boolean; nodes: FlowNode[] };
export type FlowRow = FlowStep[];
export type UseCase = { title: string; rows: FlowRow[] };

type NodeInput = string | [id: string, does: string];

/** Cloudflare 밖: 방문자, origin, 사내 앱 등. "이름|설명" 형식으로 설명을 붙인다. */
const out = (...labels: string[]): FlowStep => ({
  cf: false,
  nodes: labels.map((text) => {
    const [label = "", does] = text.split("|");
    return { label, does };
  }),
});

/** Cloudflare 제품. 제품 id만 적거나 [id, 하는 일]로 적는다. */
const cf = (...items: NodeInput[]): FlowStep => ({
  cf: true,
  nodes: items.map((item) => {
    const [id, does] = typeof item === "string" ? [item, undefined] : item;
    return { label: findProduct(id)?.name ?? id, does, productId: id };
  }),
});

export const packageFlows: Record<string, FlowRow[]> = {
  "media-delivery": [
    [out("파트너|원본 업로드"), cf(["r2", "이미지와 영상 원본 저장"], ["stream", "영상 인코딩"])],
    [out("방문자"), cf(["cache", "edge에서 응답"]), cf(["images", "화면에 맞게 변환"], ["stream", "화질을 맞춰 재생"]), cf(["r2", "원본"])],
  ],
  "web-app-protection": [
    [
      out("방문자", "공격자와 봇"),
      cf(["ddos-protection", "대량 공격 완화"]),
      cf(["bot-management", "봇 점수 계산"], ["turnstile", "사람인지 확인"]),
      cf(["waf", "공격 요청 차단"], ["rate-limiting", "과도한 요청 제한"]),
      out("origin|웹 서버"),
    ],
  ],
  "api-protection": [
    [
      out("모바일 앱", "파트너 시스템"),
      cf(["api-shield", "엔드포인트 파악, 스키마 검증"]),
      cf(["waf", "공격 요청 차단"], ["rate-limiting", "호출량 제한"], ["bot-management", "자동화 호출 구분"]),
      out("origin|API 서버"),
    ],
  ],
  "zero-trust-access": [
    [out("직원", "협력사"), cf(["access", "신원과 정책 확인"]), cf(["tunnel", "바깥으로 여는 연결"]), out("사내 앱|공개 IP 없음")],
    [out("직원 기기"), cf(["gateway", "DNS와 HTTP 검사"]), cf(["browser-isolation", "원격 브라우저에서 실행"]), out("인터넷")],
  ],
  "global-performance": [
    [
      out("방문자"),
      cf(["dns", "이름 조회 응답"]),
      cf(["waiting-room", "정원을 넘으면 대기"]),
      cf(["cache", "edge에서 응답"]),
      cf(["load-balancing", "정상 origin 선택"], ["argo-smart-routing", "빠른 경로 선택"]),
      out("origin A", "origin B"),
    ],
  ],
  "ai-application": [
    [out("문서"), cf(["workers-ai", "임베딩 생성"]), cf(["vectorize", "벡터 저장"])],
    [
      out("사용자|질문"),
      cf(["workers", "앱 코드 실행"]),
      cf(["vectorize", "관련 문서 검색"]),
      cf(["ai-gateway", "캐시, 로그, 속도 제한"]),
      cf(["workers-ai", "모델 추론"]),
    ],
  ],
  "serverless-fullstack": [
    [
      out("사용자"),
      cf(["workers", "화면과 API"]),
      cf(["d1", "관계형 데이터"], ["kv", "설정과 세션"], ["durable-objects", "실시간 상태"], ["queues", "비동기 작업"]),
    ],
  ],
  "network-protection": [
    [out("인터넷 트래픽"), cf(["magic-transit", "IP 대역 광고, 공격 제거"]), out("데이터센터|터널로 전달")],
    [out("지사"), cf(["magic-wan", "거점 사이 라우팅"]), out("데이터센터", "클라우드 VPC")],
    [out("TCP, UDP 클라이언트"), cf(["dns", "이름 조회 응답"]), cf(["spectrum", "프록시, origin IP 숨김"]), out("origin|게임, 메일 서버")],
  ],
};

export const productUseCases: Record<string, UseCase> = {
  waf: {
    title: "로그인 폼으로 들어오는 SQL injection 차단",
    rows: [[out("방문자", "공격자"), cf(["waf", "규칙에 맞는 요청 차단"]), out("origin|정상 요청만 도착")]],
  },
  "rate-limiting": {
    title: "로그인 API의 무차별 대입 시도 제한",
    rows: [[out("같은 클라이언트|짧은 시간에 반복 요청"), cf(["rate-limiting", "임계치를 넘으면 차단"]), out("origin|로그인 API")]],
  },
  "ddos-protection": {
    title: "대량 트래픽 공격을 edge에서 완화",
    rows: [[out("방문자", "공격 트래픽"), cf(["ddos-protection", "공격 패턴을 탐지해 자동 완화"]), out("origin|정상 요청만 도착")]],
  },
  "bot-management": {
    title: "가격 정보를 긁어가는 스크래퍼 구분",
    rows: [[out("사람", "자동화 봇"), cf(["bot-management", "요청마다 봇 점수"]), cf(["waf", "점수로 차단, 챌린지"]), out("origin")]],
  },
  turnstile: {
    title: "CAPTCHA 없이 가입 폼의 자동 제출 방지",
    rows: [
      [out("방문자|폼을 연다"), cf(["turnstile", "위젯이 토큰 발급"]), out("방문자|폼과 토큰 제출")],
      [out("내 서버|받은 토큰 확인"), cf(["turnstile", "토큰 검증 API"]), out("내 서버|통과하면 처리")],
    ],
  },
  "api-shield": {
    title: "약속된 형식의 API 요청만 통과",
    rows: [[out("모바일 앱", "파트너 시스템"), cf(["api-shield", "스키마와 다른 요청 차단"]), out("origin|API 서버")]],
  },
  cache: {
    title: "정적 콘텐츠를 방문자 가까이에서 응답",
    rows: [[out("방문자"), cf(["cache", "저장된 응답은 바로 반환"]), out("origin|저장된 것이 없을 때만")]],
  },
  "load-balancing": {
    title: "origin 장애 때 다른 origin으로 전환",
    rows: [[out("방문자"), cf(["load-balancing", "상태 확인 후 정상 origin 선택"]), out("origin A|장애", "origin B|정상")]],
  },
  "waiting-room": {
    title: "티켓 오픈처럼 접속이 몰리는 순간",
    rows: [[out("몰려드는 방문자"), cf(["waiting-room", "정원을 넘으면 대기열 화면"]), out("origin|정해진 인원만 입장")]],
  },
  access: {
    title: "VPN 없이 사내 관리 도구에 로그인",
    rows: [[out("직원", "협력사"), cf(["access", "IdP 로그인과 정책 확인"]), out("사내 앱|허용된 사람만")]],
  },
  tunnel: {
    title: "공개 IP 없이 사내 앱을 Cloudflare에 연결",
    rows: [[out("사용자"), cf(["tunnel", "연결을 통해 요청 전달"]), out("cloudflared|안에서 바깥으로 연결"), out("사내 앱|인바운드 포트 닫힘")]],
  },
  gateway: {
    title: "직원 기기에서 악성 사이트 접속 차단",
    rows: [[out("직원 기기"), cf(["gateway", "DNS, 네트워크, HTTP 정책 검사"]), out("인터넷|허용된 곳만")]],
  },
  "browser-isolation": {
    title: "위험할 수 있는 사이트를 원격에서 열기",
    rows: [[out("직원|화면만 전달받음"), cf(["browser-isolation", "원격 브라우저가 페이지 실행"]), out("웹 사이트")]],
  },
  dlp: {
    title: "고객 정보가 외부 서비스로 올라가는 것 차단",
    rows: [[out("직원|파일 업로드"), cf(["gateway", "HTTP 트래픽 검사"]), cf(["dlp", "민감한 데이터 패턴 탐지"]), out("외부 SaaS")]],
  },
  dns: {
    title: "도메인의 이름 조회에 응답",
    rows: [[out("방문자|도메인 조회"), cf(["dns", "권한 있는 네임서버로 응답"]), out("방문자|받은 주소로 접속")]],
  },
  spectrum: {
    title: "게임 서버처럼 웹이 아닌 서비스 보호",
    rows: [[out("TCP, UDP 클라이언트"), cf(["spectrum", "프록시, origin IP 숨김"]), out("origin|게임, 메일, SSH 서버")]],
  },
  "argo-smart-routing": {
    title: "먼 지역 방문자의 동적 요청 가속",
    rows: [[out("방문자"), cf(["argo-smart-routing", "혼잡이 적은 경로로 전달"]), out("origin")]],
  },
  "magic-transit": {
    title: "자체 IP 대역 전체를 DDoS에서 보호",
    rows: [[out("인터넷 트래픽"), cf(["magic-transit", "IP 대역 광고, 공격 제거"]), out("데이터센터|터널로 깨끗한 트래픽 전달")]],
  },
  "magic-wan": {
    title: "지사와 데이터센터를 하나의 네트워크로",
    rows: [[out("지사 A", "지사 B"), cf(["magic-wan", "거점 사이 라우팅"]), out("데이터센터", "클라우드 VPC")]],
  },
  workers: {
    title: "서버 없이 API를 전 세계에 배포",
    rows: [[out("사용자"), cf(["workers", "가까운 위치에서 코드 실행"]), cf(["d1", "바인딩으로 연결"], ["r2", "바인딩으로 연결"], ["kv", "바인딩으로 연결"])]],
  },
  r2: {
    title: "사용자가 올린 파일을 저장하고 내보내기",
    rows: [
      [out("브라우저|Presigned URL로 업로드"), cf(["r2", "객체 저장"])],
      [out("방문자"), cf(["cache", "사용자 지정 도메인"]), cf(["r2", "객체 반환"])],
    ],
  },
  images: {
    title: "원본 하나로 화면마다 맞는 이미지 제공",
    rows: [[out("휴대폰|작은 화면", "데스크톱|큰 화면"), cf(["images", "크기와 포맷 변환"]), cf(["r2", "원본 한 벌"])]],
  },
  stream: {
    title: "영상을 올리고 어디서나 재생",
    rows: [
      [out("원본 영상|업로드"), cf(["stream", "인코딩과 저장"])],
      [out("시청자"), cf(["stream", "네트워크에 맞는 화질로 전송"])],
    ],
  },
  d1: {
    title: "Worker에서 SQL로 데이터 읽고 쓰기",
    rows: [[out("사용자"), cf(["workers", "API 코드"]), cf(["d1", "SQL 질의 실행"])]],
  },
  kv: {
    title: "자주 읽는 설정 값을 가까이에서 조회",
    rows: [[out("사용자"), cf(["workers", "API 코드"]), cf(["kv", "키로 값 읽기"])]],
  },
  "durable-objects": {
    title: "여러 사용자가 같은 채팅방 상태 공유",
    rows: [[out("사용자 A", "사용자 B"), cf(["workers", "같은 객체로 전달"]), cf(["durable-objects", "채팅방 하나의 상태 보관"])]],
  },
  queues: {
    title: "오래 걸리는 작업을 응답과 분리",
    rows: [[out("사용자|바로 응답받음"), cf(["workers", "메시지를 넣는다"]), cf(["queues", "메시지 보관"]), cf(["workers", "나중에 꺼내 처리"])]],
  },
  "workers-ai": {
    title: "Worker에서 모델을 호출해 요약 만들기",
    rows: [[out("사용자|글 요약 요청"), cf(["workers", "API 코드"]), cf(["workers-ai", "모델 추론"])]],
  },
  "ai-gateway": {
    title: "모델 호출의 비용과 오류를 한 곳에서 보기",
    rows: [[out("AI 앱"), cf(["ai-gateway", "캐시, 로그, 속도 제한"]), out("모델 제공자")]],
  },
  vectorize: {
    title: "질문과 뜻이 가까운 문서 찾기",
    rows: [[out("사용자|질문"), cf(["workers", "API 코드"]), cf(["workers-ai", "질문을 임베딩으로"]), cf(["vectorize", "가까운 벡터 검색"])]],
  },
};
