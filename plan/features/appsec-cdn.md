# AppSec / CDN feature 후보

상태: 후보 목록. 형식은 [plan/README.md](../README.md)의 4절을 따른다. 식별자 앞의 `appsec-cdn/`은 생략했다.

## 보안

| 식별자 | 제품 | 시연 | 공격 짝 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- | --- |
| `waf-managed-rules` | WAF Managed Rules | 상품 검색과 로그인에 SQLi, XSS를 보내면 차단되고 이벤트가 남는다 | SQLi, XSS payload 전송 | 실제 | 1 |
| `waf-custom-rules` | WAF Custom Rules | 국가, 경로, 헤더 조건으로 관리자 경로를 차단한다 | 조건에 맞는 요청 전송 | 실제 | 1 |
| `rate-limiting` | Rate Limiting Rules | 로그인 반복 시도가 임계치를 넘으면 차단된다 | 로그인 brute force | 실제 | 1 |
| `bot-management` | Bot Management | 자동화 도구의 요청이 낮은 bot score를 받고 차단된다 | 가격 스크래핑, credential stuffing | 실제 | 1 |
| `turnstile` | Turnstile | 로그인과 결제에 위젯을 붙여 사람과 스크립트 요청을 구분한다 | 토큰 없이 폼 제출 | 실제 | 1 |
| `api-shield` | API Shield | 스키마에 맞지 않는 요청을 차단하고 발견된 엔드포인트를 보여준다 | 스키마 위반 요청, 미등록 엔드포인트 호출 | 실제 | 1 |
| `ddos-l7` | HTTP DDoS Protection | HTTP flood가 자동으로 완화된다 | 소규모 HTTP flood | 실제 | 2 |
| `leaked-credentials` | Leaked Credentials Detection | 유출된 것으로 알려진 계정 정보로 로그인하면 탐지된다 | 테스트용 유출 계정으로 로그인 | 실제 | 2 |
| `client-side-security` | Page Shield | 결제 페이지에 삽입된 외부 스크립트를 탐지한다 | 없음 (shop에 테스트 스크립트 삽입) | 실제 | 2 |
| `mtls` | API Shield mTLS | 클라이언트 인증서가 없는 파트너 API 호출을 거부한다 | 인증서 없이 호출 | 실제 | 3 |
| `firewall-for-ai` | Firewall for AI | 쇼핑 도우미에 대한 prompt injection과 개인정보 입력을 탐지한다 | prompt injection 전송 | 실제 | 3 |
| `ai-crawl-control` | AI Crawl Control | AI 크롤러의 접근을 식별하고 제어한다 | AI 크롤러 User-Agent로 수집 | 실제 | 3 |

## 성능과 가용성

| 식별자 | 제품 | 시연 | 공격 짝 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- | --- |
| `cache` | Cache Rules, Tiered Cache | 솔루션 목록의 캐시 적중률과 응답 시간 변화를 보여준다 | 없음 (부하 생성 스크립트) | 실제 | 1 |
| `load-balancing` | Load Balancing | origin 하나를 내리면 다른 origin으로 넘어간다 | 없음 (origin 장애 유발 스크립트) | 실제 | 2 |
| `waiting-room` | Waiting Room | 세일 이벤트에 트래픽이 몰리면 대기열로 보낸다 | 없음 (부하 생성 스크립트) | 실제 | 2 |
| `logs` | Logpush | 보안 이벤트와 요청 로그를 R2로 내보낸다 | 없음 | 실제 | 3 |

`load-balancing`은 별도 origin이 있어야 의미가 있다. origin은 Containers로 확정되었고, 가능 여부는 [plan/README.md](../README.md) 1절의 "검증 필요"에 따라 0단계에서 확인한다.

Images는 R2, Stream과 한 시나리오로 묶기 위해 [developer-platform.md](developer-platform.md)의 미디어 절로 옮겼다.
