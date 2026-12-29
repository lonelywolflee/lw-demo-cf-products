# Network feature 후보

상태: 후보 목록. 형식은 [plan/README.md](../README.md)의 4절을 따른다. 식별자 앞의 `network/`는 생략했다.

이 카테고리는 실제 구성이 가능한 것만 실제로 만들고, 자체 IP prefix나 상대 장비가 필요한 제품은 아키텍처 설명과 모의 데이터로 보여준다. 모의 feature도 console에서는 같은 형식(설명, 지표 패널, dashboard 링크)으로 노출한다.

| 식별자 | 제품 | 시연 | 공격 짝 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- | --- |
| `dns` | Authoritative DNS, DNSSEC | shop 도메인의 응답 속도와 DNSSEC 서명을 보여준다 | 대량 DNS 질의 | 실제 | 1 |
| `spectrum` | Spectrum | HTTP가 아닌 TCP 서비스(예: 재고 연동용 포트)를 Cloudflare로 프록시한다 | TCP 포트 스캔, 연결 flood | 실제 | 1 |
| `smart-routing` | Argo Smart Routing | origin까지의 경로 최적화 전후 응답 시간을 비교한다 | 없음 | 실제 | 2 |
| `network-analytics` | Network Analytics | L3/4 트래픽과 완화된 공격을 한 화면에서 보여준다 | 없음 | 실제 | 2 |
| `magic-transit` | Magic Transit | 자체 IP 대역 전체를 L3 DDoS로부터 보호하는 구조를 설명한다 | 없음 | 모의 | 1 |
| `magic-wan` | Magic WAN | 본사, 물류센터, 클라우드를 하나의 WAN으로 묶는 구조를 설명한다 | 없음 | 모의 | 2 |
| `magic-firewall` | Magic Firewall | 네트워크 계층에서 포트, 프로토콜, 국가 기준으로 차단하는 정책을 보여준다 | 없음 | 모의 | 2 |
| `network-interconnect` | Cloudflare Network Interconnect | 데이터센터와 Cloudflare를 전용 회선으로 잇는 구성을 설명한다 | 없음 | 모의 | 3 |
| `network-monitoring` | Magic Network Monitoring | flow 데이터를 기반으로 트래픽 이상을 탐지하는 화면을 보여준다 | 없음 | 모의 | 3 |

## 검토할 점

- `spectrum`은 계정에 entitlement가 있어야 하고 TCP origin이 필요하다. origin은 Containers로 확정되었고, 가능 여부는 [plan/README.md](../README.md) 1절의 "검증 필요"에 따라 0단계에서 확인한다.
- `magic-wan`은 IPsec 터널을 맺을 상대(예: 가상 라우터)를 준비하면 실제 구성으로 바꿀 수 있다.
- Magic 계열 제품은 명칭이 바뀌었을 수 있다. feature 확정 전에 현재 공식 명칭과 대조한다.
