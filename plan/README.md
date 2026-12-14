# 데모 기획 개요

상태: 1, 2, 3, 5, 6절은 확정이다. 우선순위 2, 3인 feature 후보와 7절은 아직 검토 대상이다.

## 1. 확정된 전제

| 항목 | 결정 |
| --- | --- |
| 데모 컨셉 | 가상의 SaaS 마켓플레이스 "CF SaaS Marketplace". 실제 Cloudflare 제품과, 제품을 Use Case로 묶은 패키지를 전시한다. 제품 소개 자료로도 쓸 수 있게 만든다 (2026-12-09에 이커머스 쇼핑몰에서 변경) |
| 계정 범위 | Enterprise. AppSec/CDN, SASE/ZTNA, Developer Platform은 실제 구성. Network는 가능한 것만 실제 구성하고 나머지는 아키텍처 설명과 모의 데이터로 대신한다. |
| Dashboard | 데모 UI 안에 feature별 실시간 지표 패널을 두고, 해당 Cloudflare dashboard 화면으로 가는 링크도 함께 제공한다. |
| Web 스택 | React + Vite, Workers static assets로 배포 |
| Backend | Workers |
| Infra | Terraform |
| 별도 origin | Cloudflare Containers로 하나 둔다. Load Balancing, Tunnel, Spectrum 시연의 대상이다. 아래 "검증 필요" 참고. |
| IdP | Access의 일회용 PIN |
| console 접근 | Access로 보호한다. 이 로그인 자체가 `sase-ztna/access-console` feature다. |
| UI 언어 | 한국어 / 영어 전환. 화면 문구는 코드에 직접 쓰지 않고 언어별 리소스로 분리한다. |

**검증 필요**: Containers는 Worker를 통해 요청을 받는 구조여서 Load Balancing pool이나 Spectrum의 origin으로 직접 지정할 수 있는지 확인되지 않았다. 컨테이너 안에서 cloudflared를 실행해 Tunnel로 노출하는 방식을 0단계에서 먼저 시험한다. 되지 않으면 외부 VM으로 바꾸거나 해당 feature를 모의로 돌린다.

## 2. 구성 요소 (확정)

데모는 세 가지 화면으로 이루어진다.

- **shop**: 가상의 SaaS 마켓플레이스 "CF SaaS Marketplace"다. 랜딩, Use Case 패키지, 제품 카탈로그, 파트너가 등록한 솔루션(이미지와 소개 영상), 파트너 관리 화면(솔루션 등록, 수정, 삭제)을 갖는다. Cloudflare 제품이 보호하고 가속하는 대상이자 attacker의 공격 대상이다. 실제 판매 페이지가 아니라 데모용 가상 서비스라는 점을 모든 화면에 표시한다.
- **console**: 발표자가 고객에게 보여주는 화면이다. 4개 카테고리로 feature를 탐색하고, feature마다 설명, 시연 실행, 실시간 지표 패널, Cloudflare dashboard 링크를 제공한다.
- **attacker**: 발표자의 로컬에서 실행하는 공격 도구다. 시나리오를 골라 shop을 공격하고, 그 결과가 console의 지표 패널과 Cloudflare dashboard에 나타난다.

시연의 기본 흐름은 "attacker에서 공격 실행 → console에서 차단과 지표 확인 → Cloudflare dashboard에서 실제 이벤트 확인"이다.

```
attacker (로컬)  ──공격──▶  Cloudflare edge  ──▶  shop (web + backend)
                              │
                              └─ 지표 / 이벤트 ─▶  console  ─링크─▶  Cloudflare dashboard
```

## 3. 폴더 구조 (확정)

```
cloudflare/
  web/
    shop/                 쇼핑몰 UI
    console/              데모 콘솔 UI
  backend/
    shop-api/             쇼핑몰 API (상품, 주문, 인증)
    console-api/          지표 조회 (GraphQL Analytics API 프록시), feature 메타데이터
    origin/               Containers로 실행하는 별도 origin
    features/<category>/<feature>/   feature 전용 Worker가 필요할 때만
  infra/
    modules/<category>/<feature>/    feature 하나가 Terraform 모듈 하나
    envs/demo/            모듈을 조합하는 루트
attacker/
  web/                    시나리오 선택과 결과 UI
  scripts/<category>/<feature>/      feature와 짝을 이루는 공격 스크립트
docs/
  <category>/<feature>.md  고객 설명용 자료
plan/
  README.md               이 문서
  features/<category>.md  카테고리별 feature 정의
```

feature 식별자는 `<category>/<feature>` 형태로 통일하고 web, backend, infra, attacker, docs에서 같은 이름을 쓴다. console은 feature 메타데이터(이름, 카테고리, 제품, 실제/모의 여부, dashboard 링크)를 한 곳에서 읽어 화면을 구성한다.

## 4. feature 정의 형식

각 feature는 `plan/features/<category>.md`에 아래 항목으로 정의한다.

- **식별자**: `<category>/<feature>`
- **제품**: 대상 Cloudflare 제품
- **시연**: 고객에게 보여줄 내용 한두 문장
- **공격 짝**: 이 feature를 시연하는 attacker 시나리오. 없으면 "없음"
- **구현**: 실제(계정에 실제 구성) 또는 모의(설명과 모의 데이터)
- **우선순위**: 1(핵심), 2(다음), 3(선택)

현재 각 카테고리 문서에는 후보 목록만 있다. 후보를 고른 뒤 선택된 feature마다 세부 정의(화면, API, Terraform 리소스, 완료 기준)를 추가한다.

- [AppSec / CDN](features/appsec-cdn.md)
- [SASE / ZTNA](features/sase-ztna.md)
- [Network](features/network.md)
- [Developer Platform](features/developer-platform.md)

## 5. 개발 단계 (확정)

| 단계 | 내용 | 완료 기준 |
| --- | --- | --- |
| 0. 기반 | zone과 Terraform 골격, shop 최소 기능, console 뼈대와 지표 패널 공통 컴포넌트, attacker 뼈대 | 공격 하나를 실행하면 console 패널에 지표가 뜬다 |
| 1. AppSec / CDN | 우선순위 1 feature | 공격 짝과 함께 시연 가능 |
| 2. Developer Platform | shop을 구성하는 제품을 feature로 노출하고 AI 기능 추가 | console에서 제품별 동작 확인 가능 |
| 3. SASE / ZTNA | 관리자 페이지 보호, Gateway, DLP 등 | 테스트 단말에서 시연 가능 |
| 4. Network | 실제 구성 가능한 것과 모의 화면 | 4개 카테고리 모두 console에서 탐색 가능 |

Developer Platform을 2단계에 둔 이유는 shop 자체가 Workers, D1, R2 등으로 만들어지므로 0단계 산출물을 그대로 feature로 노출할 수 있기 때문이다.

## 6. 1차 범위 (확정)

각 카테고리 문서에서 우선순위 1인 feature가 1차 범위다. 모두 25개다.

| 카테고리 | 1차 범위 |
| --- | --- |
| AppSec / CDN (7) | `waf-managed-rules`, `waf-custom-rules`, `rate-limiting`, `bot-management`, `turnstile`, `api-shield`, `cache` |
| SASE / ZTNA (4) | `access-console`, `access-admin`, `tunnel`, `gateway-dns` |
| Network (3) | `dns`, `spectrum`, `magic-transit`(모의) |
| Developer Platform (11) | `workers`, `d1`, `kv`, `durable-objects`, `containers`, `workers-ai`, `observability`, 미디어: `r2`, `images`, `stream`, `media-transformations` |

### 첫 마일스톤: 미디어 데모 (2026-12-15 ~ 17 중 하루, 미확정)

고객 대상 기술 세션(약 2시간, 엔지니어와 보안 담당자, 경영진 참석)에서 R2, Images, Stream의 use case를 반드시 보여줘야 한다. 날짜는 2026-12-15 ~ 17 중 하루로 협의 중이다. 그래서 5절의 단계 순서보다 앞서, 미디어 시나리오에 필요한 최소한만 먼저 만든다.

- 포함: zone과 Terraform 골격, shop의 판매자 업로드, 상품 목록, 상세 화면, console 뼈대와 미디어 feature 4개의 패널
- 제외: attacker, 인증과 결제, 다른 카테고리, 한국어 / 영어 전환(한 언어로 먼저 만들고 문구만 분리해 둔다)
- 시나리오와 feature별 정의는 [features/developer-platform.md](features/developer-platform.md)의 미디어 절에 있다

진행 상태 (2026-12-09): 코드와 Terraform을 작성했고 로컬에서 업로드, 목록, 상세, console 패널 4개가 동작한다. Terraform을 적용했고 Worker 두 개를 배포했다 (2026-12-09). 공개 경로와 Access 보호까지 확인했고, 아래 표의 "배포 후 확인할 것"은 아직 남아 있다.

세션 아젠다 중 R2, Stream, Images 항목을 모두 첫 마일스톤에 넣었다 (2026-12-09 확정). AI Gateway와 Cloudflare One 항목은 다른 담당자가 맡으므로 범위 밖이다.

| 아젠다 항목 | 구현 | 로컬 확인 | 배포 후 확인할 것 |
| --- | --- | --- | --- |
| 영상 업로드부터 재생까지 | 됨 | 업로드와 등록까지 | 인코딩, 재생, 제공 화질 |
| Stream 접근 제어: 서명 토큰 | 됨 | 토큰 발급, 원본 비공개 | 토큰 주소로만 재생되는지 |
| 국가별 재생 제한 (Workers 연계) | 됨 | 허용 국가가 아니면 토큰을 주지 않음 | 토큰의 국가 규칙을 Stream이 적용하는지 (VPN 등 다른 국가에서) |
| Stream 분석: 국가별 뷰어, 인기 콘텐츠 | 됨 | 토큰이 없을 때의 안내만 | GraphQL 쿼리 결과. 실패하면 dashboard 링크로 대신한다 |
| 이미지 리사이징, 변환 | 됨 | 원본 대체 동작만 | 변환, 워터마크(`draw`의 text 옵션), 용량 비교 |
| R2 Presigned URL 접근 제어 | 됨 | Worker 경유 대체 경로만 | 직접 업로드(PUT)와 5분 다운로드 링크, CORS |
| R2 IA와 라이프사이클 | 됨 | 전환 요청은 되지만 로컬은 storage class가 바뀌지 않음 | 전환 결과 표시, Terraform 라이프사이클 규칙 |
| Stream과 R2의 역할 구분 | 됨 | console Stream 패널의 비교표 | 없음 |

배포에 필요한 것은 다음과 같다.

- `CLOUDFLARE_API_TOKEN`과 `terraform.tfvars`(console 허용 이메일)를 준비해 Terraform 적용, 이어서 `pnpm deploy:shop`, `pnpm deploy:console`. Terraform은 2026-12-09에 적용했다 (버킷 `cf-demo-media`, `cf-demo-private`). 도메인과 vars는 `wrangler.jsonc`의 `env.production`에 들어 있다
- secret: `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (두 Worker, 두 버킷에 대한 객체 읽기 쓰기), `ANALYTICS_API_TOKEN` (console, Account Analytics 읽기)
- console은 버킷을 바꾸는 API가 있으므로 `sase-ztna/access-console` 모듈(이번에 함께 작성)을 적용한 뒤에 배포한다
- console의 dashboard 딥링크 경로 확인
- Terraform은 `terraform validate`를 통과했다. 실제 계정에 `plan`과 `apply`는 아직 하지 않았다

기획과 다르게 만든 점은 다음과 같다.

- 업로드는 R2 API 키가 있으면 Presigned URL로 R2에 직접 가고, 없으면(로컬) shop-api Worker를 거친다
- 버킷이 두 개다. 공개 버킷은 사용자 지정 도메인으로 제공하고, 비공개 버킷에는 서명 재생 영상의 원본과 상품 정보를 둔다. 공개 버킷에 두면 서명 재생을 걸어도 원본이 그대로 열리기 때문이다
- 영상은 R2에 올린 뒤 Stream이 그 URL에서 가져가도록 등록한다. 비공개 원본은 일회용 값이 들어간 shop-api 주소로 가져가고, 인코딩이 끝나면 그 주소를 닫는다
- 국가를 지정하면 서명 재생이 함께 켜진다. 국가 제한은 토큰으로만 강제할 수 있기 때문이다
- IA 라이프사이클은 비공개 버킷에만 건다. 공개 버킷의 원본은 Media Transformations가 계속 읽는데 IA는 읽을 때 비용이 붙는다
- shop의 쓰기 API(상품 등록, 수정, 삭제, 업로드)는 `/api/seller/` 아래에 두고 `sase-ztna/access-admin`으로 보호한다. 공개 도메인에 로그인 없는 업로드를 열어 둘 수 없어서 첫 마일스톤에 앞당겨 넣었다 (2026-12-09)
- 상품 정보는 D1 대신 R2에 JSON으로 둔다. `developer-platform/d1`을 만들 때 옮긴다
- web과 backend가 함께 쓰는 코드를 위해 `cloudflare/shared/`를 추가했다

## 7. 결정이 필요한 항목

0. **컨셉 변경에 따른 feature 문구**: `plan/features/`의 시연 문구 일부(장바구니, 결제, 주문, 재고)는 이커머스 쇼핑몰을 전제로 쓰였다. 해당 feature를 만들기 전에 마켓플레이스에 맞는 시나리오(체험 신청, 구독, 파트너 정산 등)로 다시 정한다.

1. **Terraform state 위치**: zone은 `lonelywolf.pro`, 서브도메인은 `cf-demo-<이름>` 형식으로 정했다 (2026-12-09). state는 아직 로컬 파일이다.
2. **데모 날짜**: 2026-12-15 ~ 17 중 확정된 날짜.
3. **테스트 단말**: `gateway-dns` 등 WARP가 필요한 시연에 쓸 단말.
4. **모의 feature의 표시 방식**: 모의임을 화면에 명시할지, 명시한다면 어떤 형태로 할지.
5. **제품명**: 일부 제품은 최근 이름이 바뀌었을 수 있다. feature 확정 전에 현재 공식 명칭과 대조한다.
