# SASE / ZTNA feature 후보

상태: 후보 목록. 형식은 [plan/README.md](../README.md)의 4절을 따른다. 식별자 앞의 `sase-ztna/`는 생략했다.

이 카테고리는 "마켓플레이스를 운영하는 회사의 직원과 내부 시스템"을 대상으로 한다. IdP는 Access의 일회용 PIN을 쓴다. Gateway, Device Posture, DLP 등은 WARP가 설치된 테스트 단말이 필요하다.

| 식별자 | 제품 | 시연 | 공격 짝 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- | --- |
| `access-console` | Access | console 자체가 Access 뒤에 있어, 발표자가 일회용 PIN으로 로그인하는 과정을 그대로 보여준다 | 인증 없이 console 접근 | 실제 | 1 |
| `access-admin` | Access | IdP 로그인과 정책을 통과한 사용자만 shop의 파트너 관리 기능을 사용한다 | 인증 없이 관리자 경로 접근 | 실제 | 1 |
| `tunnel` | Cloudflare Tunnel | 공인 IP가 없는 내부 시스템(재고 관리 등)을 Tunnel로 연결한다 | origin IP 직접 접근 시도 | 실제 | 1 |
| `gateway-dns` | Gateway DNS 정책 | 악성 도메인과 금지 카테고리 조회가 차단된다 | 테스트 단말에서 차단 대상 도메인 조회 | 실제 | 1 |
| `gateway-http` | Gateway HTTP 정책 | 승인되지 않은 SaaS 접속과 파일 업로드를 차단한다 | 테스트 단말에서 차단 대상 접속 | 실제 | 2 |
| `device-posture` | WARP, Device Posture | 조건(OS 버전, 디스크 암호화 등)을 만족하지 않는 단말은 관리자 페이지에 들어가지 못한다 | 조건 미달 단말로 접근 | 실제 | 2 |
| `dlp` | DLP | 고객 개인정보가 담긴 파일을 외부로 올리면 차단된다 | 테스트 개인정보 파일 업로드 | 실제 | 2 |
| `browser-isolation` | Browser Isolation | 위험한 사이트를 원격 브라우저에서 열고 복사, 다운로드를 막는다 | 없음 | 실제 | 2 |
| `access-infrastructure` | Access for Infrastructure | 운영자의 SSH 접속을 단기 인증서로 허용하고 명령을 기록한다 | 키 없이 SSH 접속 시도 | 실제 | 3 |
| `ai-usage` | Gateway, DLP (AI 앱 제어) | 직원의 생성형 AI 사용을 식별하고 민감 정보 입력을 막는다 | 테스트 단말에서 민감 정보 입력 | 실제 | 3 |
| `casb` | CASB | 연결된 SaaS의 잘못된 설정과 공유 상태를 보여준다 | 없음 | 모의 | 3 |
| `email-security` | Email Security | 피싱 메일이 탐지, 격리되는 과정을 보여준다 | 없음 | 모의 | 3 |

`casb`와 `email-security`는 연동할 SaaS 테넌트와 메일 도메인이 필요해 우선 모의로 두었다. 준비할 수 있다면 실제로 바꾼다.
