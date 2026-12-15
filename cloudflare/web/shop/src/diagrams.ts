/**
 * 패키지와 제품의 개념도. 요청이 실제로 지나가는 경로를 단순화해서 그린다.
 * 한 줄(row)이 경로 하나이고 왼쪽에서 오른쪽으로 읽는다. Cloudflare 안의 단계는 한 상자로 묶여 보인다.
 * 단계 앞의 화살표는 두 가지다. 양방향(기본)은 요청을 보내고 응답을 받는 관계이고,
 * 한 방향(cfOne, outOne)은 데이터를 넘기기만 하는 관계(업로드, 복사, 대기열, 터널 전달)다.
 * 한 단계에 노드가 여럿이면 앞 단계가 그중 필요한 것을 쓴다.
 * 실제 제품을 소개하는 자료이므로 없는 동작을 그리지 않는다. 바꿀 때는 공식 문서와 대조한다.
 */
import { findProduct } from "./catalog.ts";

export type FlowNode = { label: string; does?: string; productId?: string };
export type FlowStep = { cf: boolean; both: boolean; nodes: FlowNode[] };
export type FlowRow = { label?: string; steps: FlowStep[] };
export type UseCase = { title: string; rows: FlowRow[] };

type NodeInput = string | [id: string, does: string];

const outNodes = (labels: string[]): FlowNode[] =>
  labels.map((text) => {
    const [label = "", does] = text.split("|");
    return { label, does };
  });
const cfNodes = (items: NodeInput[]): FlowNode[] =>
  items.map((item) => {
    const [id, does] = typeof item === "string" ? [item, undefined] : item;
    return { label: findProduct(id)?.name ?? id, does, productId: id };
  });

/** Cloudflare 밖: 방문자, origin, 사내 앱 등. "이름|설명" 형식으로 설명을 붙인다. 앞 단계와 요청, 응답을 주고받는다. */
export const out = (...labels: string[]): FlowStep => ({ cf: false, both: true, nodes: outNodes(labels) });
/** Cloudflare 밖의 대상으로 데이터를 넘기기만 한다 */
export const outOne = (...labels: string[]): FlowStep => ({ cf: false, both: false, nodes: outNodes(labels) });
/** Cloudflare 제품. 제품 id만 적거나 [id, 하는 일]로 적는다. 앞 단계와 요청, 응답을 주고받는다. */
export const cf = (...items: NodeInput[]): FlowStep => ({ cf: true, both: true, nodes: cfNodes(items) });
/** 앞 단계가 데이터를 넘기기만 하는 Cloudflare 제품 */
export const cfOne = (...items: NodeInput[]): FlowStep => ({ cf: true, both: false, nodes: cfNodes(items) });
export const row = (label: string | undefined, ...steps: FlowStep[]): FlowRow => ({ label, steps });

export const packageFlows: Record<string, FlowRow[]> = {
  "media-delivery": [
    row("업로드", out("파트너|이미지와 영상 원본"), cfOne(["r2", "원본 저장"]), cfOne(["stream", "영상을 복사해 인코딩, 저장"])),
    row("이미지 조회", out("방문자"), cf(["cache", "변환 결과를 edge에 캐시"]), cf(["images", "화면에 맞게 변환"]), cf(["r2", "원본 이미지"])),
    row("영상 재생", out("방문자"), cf(["stream", "저장한 영상을 화질에 맞춰 전송"])),
    row("영상 미리보기", out("방문자"), cf(["media-transformations", "썸네일과 짧은 클립 생성"]), cf(["r2", "원본 영상"])),
  ],
  "web-app-protection": [
    row(
      "웹 요청",
      out("방문자", "공격자와 봇"),
      cf(["ddos-protection", "대량 공격 완화"]),
      cf(["bot-management", "봇 점수 계산"]),
      cf(["waf", "공격 요청, 봇 점수 낮은 요청 차단"], ["rate-limiting", "과도한 요청 제한"]),
      out("origin|웹 서버"),
    ),
    row("가입, 로그인 폼", out("방문자|폼 접속"), cf(["turnstile", "사람인지 확인하고 토큰 발급"])),
    row("폼 제출 검증", out("origin|받은 토큰 확인"), cf(["turnstile", "토큰 검증 API"])),
  ],
  "api-protection": [
    row(
      "API 호출",
      out("모바일 앱", "파트너 시스템"),
      cf(["api-shield", "엔드포인트 탐지, 스키마 검증"]),
      cf(["waf", "공격 요청 차단"], ["rate-limiting", "호출량 제한"], ["bot-management", "자동화 호출 구분"]),
      out("origin|API 서버"),
    ),
  ],
  "zero-trust-access": [
    row("사내 앱 접속", out("직원", "협력사"), cf(["access", "신원과 정책 확인"]), cf(["tunnel", "아웃바운드 연결로 전달"]), out("사내 앱|공개 IP 없음")),
    row("인터넷 사용", out("직원 기기"), cf(["gateway", "DNS와 HTTP 검사"]), cf(["browser-isolation", "원격 브라우저에서 실행"]), out("인터넷")),
  ],
  "global-performance": [
    row("DNS 조회", out("방문자"), cf(["dns", "도메인의 IP 주소 응답"])),
    row(
      "웹 요청",
      out("방문자"),
      cf(["waiting-room", "허용 인원을 넘으면 대기"]),
      cf(["cache", "캐시된 응답은 바로 반환"]),
      cf(["load-balancing", "정상 origin 선택"], ["argo-smart-routing", "빠른 경로 선택"]),
      out("origin A", "origin B"),
    ),
  ],
  "ai-application": [
    row("문서 색인", out("문서"), cfOne(["workers-ai", "임베딩 생성"]), cfOne(["vectorize", "벡터 저장"])),
    row("관련 문서 검색", out("사용자|질문"), cf(["workers", "앱 코드 실행"]), cf(["vectorize", "의미가 유사한 문서 반환"])),
    row("답변 생성", cf(["workers", "질문과 문서 전달"]), cf(["ai-gateway", "캐시, 로그, 속도 제한"]), cf(["workers-ai", "모델 추론"])),
  ],
  "serverless-fullstack": [
    row(
      "앱 요청",
      out("사용자"),
      cf(["workers", "화면과 API"]),
      cf(["d1", "관계형 데이터"], ["kv", "설정과 세션"], ["durable-objects", "실시간 상태"], ["queues", "비동기 작업"]),
    ),
  ],
  "network-protection": [
    row("IP 대역 보호", out("인터넷 트래픽"), cfOne(["magic-transit", "BGP로 IP 대역 광고, 공격 차단"]), outOne("데이터센터|터널로 받고 응답은 직접 반환")),
    row("거점 연결", out("지사"), cf(["magic-wan", "거점 사이 라우팅"]), out("데이터센터", "클라우드 VPC")),
    row("TCP, UDP 서비스", out("클라이언트"), cf(["spectrum", "프록시, origin IP 숨김"]), out("origin|게임, 메일 서버")),
    row("DNS 조회", out("클라이언트"), cf(["dns", "도메인의 IP 주소 응답"])),
  ],
  "data-platform": [
    row(
      "이벤트 수집",
      out("앱, Worker|이벤트 전송"),
      cfOne(["basin-pipelines", "SQL로 검증, 변환"]),
      cfOne(["basin-catalog", "Iceberg 테이블 메타데이터"], ["r2", "데이터 파일 저장"]),
    ),
    row("SQL 분석", out("분석가|SQL 쿼리"), cf(["basin-sql", "분산 쿼리 실행"]), cf(["basin-catalog", "테이블 위치 조회"], ["r2", "데이터 파일 읽기"])),
    row("외부 엔진 연결", out("외부 쿼리 엔진|Iceberg REST"), cf(["basin-catalog", "테이블 메타데이터 응답"]), cf(["r2", "데이터 파일 읽기"])),
  ],
  "multi-tenant-platform": [
    row(
      "고객 코드 실행",
      out("고객의 사용자"),
      cf(["workers", "dispatch Worker: 고객 식별, 한도 적용"]),
      cf(["workers-for-platforms", "고객별 격리된 Worker 실행"]),
      cf(["d1", "바인딩으로 제공"], ["kv", "바인딩으로 제공"], ["r2", "바인딩으로 제공"]),
    ),
    row("외부 호출 통제", cf(["workers-for-platforms", "고객 코드의 fetch()"]), cf(["workers", "outbound Worker: 차단, 기록"]), out("외부 API")),
  ],
};

export const productUseCases: Record<string, UseCase> = {
  waf: {
    title: "로그인 폼으로 들어오는 SQL injection 차단",
    rows: [row(undefined, out("방문자", "공격자"), cf(["waf", "규칙에 맞는 요청 차단"]), out("origin|정상 요청만 도착"))],
  },
  "rate-limiting": {
    title: "로그인 API의 무차별 대입 시도 제한",
    rows: [row(undefined, out("같은 클라이언트|짧은 시간에 반복 요청"), cf(["rate-limiting", "임계치를 넘으면 차단"]), out("origin|로그인 API"))],
  },
  "ddos-protection": {
    title: "대량 트래픽 공격을 edge에서 완화",
    rows: [row(undefined, out("방문자", "공격 트래픽"), cf(["ddos-protection", "공격 패턴을 탐지해 자동 완화"]), out("origin|정상 요청만 도착"))],
  },
  "bot-management": {
    title: "가격 정보를 수집하는 스크래퍼 탐지",
    rows: [row(undefined, out("사람", "자동화 봇"), cf(["bot-management", "요청마다 봇 점수"]), cf(["waf", "점수로 차단, 챌린지"]), out("origin"))],
  },
  turnstile: {
    title: "CAPTCHA 없이 가입 폼의 자동 제출 방지",
    rows: [
      row("토큰 발급", out("방문자|폼 접속"), cf(["turnstile", "위젯이 토큰 발급"])),
      row("폼 제출", out("방문자|폼과 토큰 제출"), out("내 서버|검증 통과 시 처리"), cf(["turnstile", "토큰 검증 API"])),
    ],
  },
  "api-shield": {
    title: "스키마에 맞는 API 요청만 통과",
    rows: [row(undefined, out("모바일 앱", "파트너 시스템"), cf(["api-shield", "스키마와 다른 요청 차단"]), out("origin|API 서버"))],
  },
  cache: {
    title: "정적 콘텐츠를 방문자 가까이에서 응답",
    rows: [row(undefined, out("방문자"), cf(["cache", "캐시된 응답은 바로 반환"]), out("origin|캐시에 없을 때만 요청"))],
  },
  "load-balancing": {
    title: "origin 장애 때 다른 origin으로 전환",
    rows: [row(undefined, out("방문자"), cf(["load-balancing", "상태 확인 후 정상 origin 선택"]), out("origin A|장애", "origin B|정상"))],
  },
  "waiting-room": {
    title: "티켓 오픈처럼 접속이 몰리는 시간대",
    rows: [row(undefined, out("동시 접속 방문자"), cf(["waiting-room", "허용 인원을 넘으면 대기열 화면"]), out("origin|허용 인원만 입장"))],
  },
  access: {
    title: "VPN 없이 사내 관리 도구에 로그인",
    rows: [row(undefined, out("직원", "협력사"), cf(["access", "IdP 로그인과 정책 확인"]), out("사내 앱|허용된 사람만"))],
  },
  tunnel: {
    title: "공개 IP 없이 사내 앱을 Cloudflare에 연결",
    rows: [
      row("터널 연결", out("cloudflared|사내에서 실행"), cfOne(["tunnel", "아웃바운드 연결 유지"])),
      row("요청 전달", out("사용자"), cf(["tunnel", "유지 중인 연결로 전달"]), out("cloudflared"), out("사내 앱|인바운드 포트 닫힘")),
    ],
  },
  gateway: {
    title: "직원 기기에서 악성 사이트 접속 차단",
    rows: [row(undefined, out("직원 기기"), cf(["gateway", "DNS, 네트워크, HTTP 정책 검사"]), out("인터넷|허용된 곳만"))],
  },
  "browser-isolation": {
    title: "신뢰할 수 없는 사이트를 격리해서 열기",
    rows: [row(undefined, out("직원|화면만 전달받음"), cf(["browser-isolation", "원격 브라우저에서 페이지 실행"]), out("웹 사이트"))],
  },
  dlp: {
    title: "고객 정보의 외부 서비스 업로드 차단",
    rows: [row(undefined, out("직원|파일 업로드"), cf(["gateway", "HTTP 본문을 열어 DLP 프로필 적용"], ["dlp", "민감한 데이터 패턴 탐지"]), out("외부 SaaS|통과한 것만"))],
  },
  dns: {
    title: "도메인의 DNS 질의에 응답",
    rows: [row(undefined, out("방문자|DNS 질의"), cf(["dns", "권한 네임서버로 응답"]))],
  },
  spectrum: {
    title: "게임 서버처럼 웹이 아닌 서비스 보호",
    rows: [row(undefined, out("TCP, UDP 클라이언트"), cf(["spectrum", "프록시, origin IP 숨김"]), out("origin|게임, 메일, SSH 서버"))],
  },
  "argo-smart-routing": {
    title: "먼 지역 방문자의 동적 요청 가속",
    rows: [row(undefined, out("방문자"), cf(["argo-smart-routing", "혼잡이 적은 경로로 전달"]), out("origin"))],
  },
  "magic-transit": {
    title: "자체 IP 대역 전체를 DDoS에서 보호",
    rows: [row(undefined, out("인터넷 트래픽"), cfOne(["magic-transit", "BGP로 IP 대역 광고, 공격 차단"]), outOne("데이터센터|터널로 받고 응답은 직접 반환"))],
  },
  "magic-wan": {
    title: "지사와 데이터센터를 하나의 네트워크로",
    rows: [row(undefined, out("지사 A", "지사 B"), cf(["magic-wan", "거점 사이 라우팅"]), out("데이터센터", "클라우드 VPC"))],
  },
  workers: {
    title: "서버 없이 API를 전 세계에 배포",
    rows: [row(undefined, out("사용자"), cf(["workers", "가까운 위치에서 코드 실행"]), cf(["d1", "바인딩으로 연결"], ["r2", "바인딩으로 연결"], ["kv", "바인딩으로 연결"]))],
  },
  r2: {
    title: "사용자가 올린 파일을 저장하고 내보내기",
    rows: [
      row("업로드", out("브라우저|Presigned URL로 직접 전송"), cfOne(["r2", "객체 저장"])),
      row("조회", out("방문자"), cf(["cache", "사용자 지정 도메인"]), cf(["r2", "객체 반환"])),
    ],
  },
  images: {
    title: "원본 하나로 화면마다 맞는 이미지 제공",
    rows: [
      row("외부 저장소의 원본 변환", out("휴대폰", "데스크톱"), cf(["images", "요청한 크기와 포맷으로 변환"]), cf(["r2", "원본 하나"])),
      row("Images에 저장한 이미지 제공", out("휴대폰", "데스크톱"), cf(["images", "저장한 이미지를 변환해 전송"])),
    ],
  },
  stream: {
    title: "영상을 올리고 어디서나 재생",
    rows: [
      row("업로드", out("원본 영상|직접 올리거나 URL에서 가져옴"), cfOne(["stream", "복사해 인코딩, 저장"])),
      row("재생", out("시청자"), cf(["stream", "네트워크에 맞는 화질로 전송"])),
    ],
  },
  "media-transformations": {
    title: "원본 영상에서 썸네일과 미리보기 클립 만들기",
    rows: [
      row("미리보기 클립", out("방문자|카드에 마우스를 올림"), cf(["media-transformations", "앞부분 몇 초를 저해상도 MP4로"]), cf(["r2", "원본 영상"])),
      row("썸네일", out("방문자"), cf(["media-transformations", "지정한 시점의 프레임을 이미지로"]), cf(["r2", "원본 영상"])),
    ],
  },
  d1: {
    title: "Worker에서 SQL로 데이터 읽고 쓰기",
    rows: [row(undefined, out("사용자"), cf(["workers", "API 코드"]), cf(["d1", "SQL 질의 실행"]))],
  },
  kv: {
    title: "자주 읽는 설정 값을 가까이에서 조회",
    rows: [row(undefined, out("사용자"), cf(["workers", "API 코드"]), cf(["kv", "키로 값 읽기"]))],
  },
  "durable-objects": {
    title: "여러 사용자가 같은 채팅방 상태 공유",
    rows: [row(undefined, out("사용자 A", "사용자 B"), cf(["workers", "같은 객체로 라우팅"]), cf(["durable-objects", "채팅방 하나의 상태 보관"]))],
  },
  queues: {
    title: "오래 걸리는 작업을 응답과 분리",
    rows: [row(undefined, out("사용자|즉시 응답받음"), cf(["workers", "메시지 전송"]), cfOne(["queues", "메시지 보관"]), cfOne(["workers", "비동기로 처리"]))],
  },
  "workers-ai": {
    title: "Worker에서 모델을 호출해 요약 만들기",
    rows: [row(undefined, out("사용자|글 요약 요청"), cf(["workers", "API 코드"]), cf(["workers-ai", "모델 추론"]))],
  },
  "ai-gateway": {
    title: "모델 호출의 비용과 오류를 한 곳에서 보기",
    rows: [row(undefined, out("AI 앱"), cf(["ai-gateway", "캐시, 로그, 속도 제한"]), out("모델 제공자"))],
  },
  vectorize: {
    title: "질문과 의미가 유사한 문서 검색",
    rows: [
      row("질문 임베딩", out("사용자|질문"), cf(["workers", "API 코드"]), cf(["workers-ai", "임베딩 생성"])),
      row("검색", cf(["workers", "임베딩 전달"]), cf(["vectorize", "유사한 벡터 반환"])),
    ],
  },
  "workers-for-platforms": {
    title: "고객이 작성한 코드를 고객별로 격리해 실행",
    rows: [
      row(
        undefined,
        out("고객의 사용자|customer-a.example.com"),
        cf(["workers", "dispatch Worker: 호스트 이름으로 고객 식별"]),
        cf(["workers-for-platforms", "namespace에서 고객의 Worker 실행"]),
      ),
    ],
  },
  "basin-pipelines": {
    title: "앱의 클릭 이벤트를 분석용 테이블로 적재",
    rows: [
      row(
        undefined,
        out("앱, Worker|HTTP 또는 바인딩으로 전송"),
        cfOne(["basin-pipelines", "SQL로 검증, 필터링, 변환"]),
        cfOne(["basin-catalog", "Iceberg 테이블"], ["r2", "Parquet, JSON 파일"]),
      ),
    ],
  },
  "basin-catalog": {
    title: "R2의 데이터를 여러 쿼리 엔진이 함께 쓰는 테이블로 관리",
    rows: [
      row("테이블 조회", out("쿼리 엔진|Iceberg REST"), cf(["basin-catalog", "테이블 메타데이터 응답"]), cf(["r2", "데이터 파일 읽기"])),
      row("자동 유지보수", cf(["basin-catalog", "compaction, snapshot 만료"]), cf(["r2", "데이터 파일 정리"])),
    ],
  },
  "basin-sql": {
    title: "R2에 쌓인 이벤트를 SQL로 집계",
    rows: [row(undefined, out("분석가|SQL 쿼리"), cf(["basin-sql", "분산 쿼리 실행"]), cf(["basin-catalog", "테이블 위치 조회"], ["r2", "데이터 파일 읽기"]))],
  },
};
