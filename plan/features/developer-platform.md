# Developer Platform feature 후보

상태: 후보 목록. 형식은 [plan/README.md](../README.md)의 4절을 따른다. 식별자 앞의 `developer-platform/`은 생략했다.

이 카테고리의 feature는 대부분 shop을 구성하는 부품이다. 따로 데모용 기능을 만들기보다 shop이 실제로 쓰는 제품을 console에서 "이 기능은 이 제품으로 동작한다"는 형태로 노출한다. 공격 짝은 대부분 없다.

## 컴퓨팅과 저장소

| 식별자 | 제품 | 시연 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- |
| `workers` | Workers, Static Assets | shop UI와 API가 전 세계 edge에서 실행되는 것과 지역별 응답 시간을 보여준다 | 실제 | 1 |
| `d1` | D1 | 상품, 주문 데이터를 조회하고 쿼리 지표를 보여준다 | 실제 | 1 |
| `kv` | Workers KV | 세션과 기능 플래그를 저장하고 전파되는 것을 보여준다 | 실제 | 1 |
| `durable-objects` | Durable Objects | 장바구니와 한정 수량 재고를 실시간으로 일관되게 처리한다 | 실제 | 1 |
| `queues` | Queues | 주문 후 처리(알림, 재고 차감)를 비동기로 넘긴다 | 실제 | 2 |
| `workflows` | Workflows | 주문 처리 단계(결제, 재고, 배송)를 재시도 가능한 흐름으로 실행한다 | 실제 | 2 |
| `hyperdrive` | Hyperdrive | 외부 PostgreSQL에 대한 연결 풀링과 캐시 효과를 보여준다 | 실제 | 3 |
| `containers` | Containers | Workers로 옮기기 어려운 레거시 서비스(재고 관리)를 컨테이너로 실행한다. 데모의 별도 origin이다 | 실제 | 1 |

## 미디어 (다음 주 데모 필수)

2026-12-15 ~ 17 중 하루에 있을 데모에서 반드시 보여줘야 하는 묶음이다. 다른 feature보다 먼저 만든다.

| 식별자 | 제품 | 시연 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- |
| `r2` | R2 | 판매자가 올린 상품 이미지와 영상 원본을 저장하고, egress 비용 없이 제공한다 | 실제 | 1 |
| `images` | Images (저장, 변환) | R2의 원본 이미지 하나를 기기와 화면에 맞는 크기와 포맷으로 변환해 제공하고 용량 차이를 보여준다 | 실제 | 1 |
| `stream` | Stream | 상품 소개 영상을 올리면 자동으로 인코딩되어 네트워크 상태에 맞는 화질로 재생된다 | 실제 | 1 |
| `media-transformations` | Media Transformations | R2의 원본 영상에서 썸네일과 짧은 미리보기 클립을 URL만으로 만든다 | 실제 | 1 |

"Stream (+ transformation)"은 Stream 재생과 Media Transformations(R2 등에 있는 영상을 URL로 변환) 두 가지로 해석했다. 다른 뜻이면 이 절을 고친다.

### 시나리오: 판매자가 상품을 등록한다

하나의 흐름으로 네 제품을 차례로 보여준다.

1. **업로드 (R2)**: 판매자 화면에서 상품 이미지와 소개 영상을 올린다. 파일은 Worker를 거치지 않고 Presigned URL로 R2에 직접 올라간다. console은 두 버킷(공개, 비공개)의 객체 목록, 저장 용량, storage class, egress 비용이 없다는 점을 보여주고, 비공개 객체의 5분짜리 다운로드 링크를 발급한다.
2. **이미지 변환 (Images)**: 상품 목록과 상세 페이지는 같은 원본을 서로 다른 크기와 포맷으로 받는다. console에서는 너비, 품질, 포맷을 바꿔 가며 원본과 변환본의 용량, 포맷을 나란히 비교한다. 워터마크 합성도 보여준다.
3. **영상 재생 (Stream)**: 소개 영상이 Stream에 등록되어 상세 페이지에서 재생된다. 판매자가 서명 재생이나 허용 국가를 지정하면 shop-api가 요청 국가를 확인한 뒤에만 재생 토큰을 발급한다. console은 인코딩 상태, 제공 화질 목록, 국가별 시청 시간과 인기 콘텐츠, Stream과 R2의 역할 비교를 보여준다.
4. **영상 변환 (Media Transformations)**: 상품 목록의 카드에 영상 썸네일을 쓰고, 마우스를 올리면 몇 초짜리 미리보기 클립이 재생된다. 둘 다 R2의 원본 영상에서 URL 옵션만으로 만든다.

판매자는 등록한 상품을 관리할 수 있다 (2026-12-15 추가).

- 상품에 설명(선택, UTF-8로 1000바이트 이하)을 적을 수 있고, 목록 카드와 상세 화면에 보인다.
- 이름, 가격, 설명을 고칠 수 있다.
- 이미지와 영상을 다른 파일로 바꿀 수 있고, 영상이 없던 상품에 영상을 더할 수 있다. 새 파일은 새 키에 올리고 이전 파일과 Stream의 이전 영상은 지운다 (같은 키에 덮어쓰면 캐시가 이전 파일을 내주기 때문이다).
- 서명 재생과 허용 국가를 바꿀 수 있다. 서명 재생을 켜거나 끄면 Stream의 설정을 바꾸고 원본을 공개 버킷과 비공개 버킷 사이로 옮긴다.
- 상품을 지우면 R2의 이미지와 영상 원본, Stream의 영상, 메타데이터가 함께 지워진다.
- 로그인한 판매자는 모든 상품을 관리할 수 있다. 상품별 소유자는 두지 않는다.

### feature별 정의

**`r2`**
- 화면: shop 판매자 업로드 폼과 등록한 상품 관리(수정, 삭제), console의 버킷 현황 패널
- API: 업로드용 Presigned URL 발급(shop-api), 객체 목록 조회, 다운로드용 Presigned URL 발급, storage class 전환(console-api)
- Terraform: 공개 버킷과 사용자 지정 도메인, 비공개 버킷, 직접 업로드용 CORS, 비공개 버킷의 영상 원본을 30일 뒤 Infrequent Access로 옮기는 라이프사이클 규칙
- 완료 기준: 업로드한 파일이 console 목록에 나타나고 공개 객체는 사용자 지정 도메인으로 열린다. 비공개 객체는 Presigned URL로만 열리고 5분 뒤에는 열리지 않는다. console에서 storage class를 바꾸면 목록에 반영된다

**`images`**
- 화면: shop 상품 목록과 상세(반응형 이미지), console의 변환 비교 패널
- API: 없음 (변환 URL을 직접 사용). 워터마크는 Worker의 Images binding 사용 여부를 구현 때 정한다
- Terraform: zone의 이미지 변환 활성화, 허용 origin 설정
- 완료 기준: console에서 옵션을 바꾸면 변환본과 용량 차이가 바로 갱신된다

**`stream`**
- 화면: shop 상세의 영상 플레이어, console의 영상 상태 패널
- API: R2 원본을 Stream에 등록, 영상 상태 조회, 서명 토큰 발급(10분, 허용 국가 규칙 포함), 시청 지표 조회(GraphQL Analytics API)
- Terraform: 없음. 영상 등록과 토큰 발급은 Worker의 Stream 바인딩으로 한다
- 완료 기준: 올린 영상이 인코딩된 뒤 shop에서 재생되고, 화질이 네트워크 상태에 따라 바뀐다. 서명 재생 영상은 영상 ID만으로는 열리지 않고, 허용 국가가 아니면 shop이 토큰을 주지 않는다. console에 국가별 시청 시간과 인기 콘텐츠가 나온다

**`media-transformations`**
- 화면: shop 상품 카드의 썸네일과 미리보기, console의 변환 옵션 패널
- API: 없음 (변환 URL을 직접 사용)
- Terraform: zone의 미디어 변환 활성화. provider 지원 여부 확인 필요
- 완료 기준: 원본 영상 하나에서 썸네일과 미리보기 클립이 나오고 console에서 옵션을 바꿔 볼 수 있다

변환 옵션 이름과 입력 제한(영상 길이, 용량)은 구현 전에 공식 문서로 확인한다.

## AI

| 식별자 | 제품 | 시연 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- |
| `workers-ai` | Workers AI | 상품 설명 생성, 리뷰 요약을 edge에서 실행한다 | 실제 | 1 |
| `vectorize` | Vectorize | 상품을 의미 기반으로 검색한다 | 실제 | 2 |
| `ai-gateway` | AI Gateway | 모델 호출의 비용, 캐시, 속도 제한을 한 곳에서 보여준다 | 실제 | 2 |
| `agents` | Agents SDK | 주문 조회와 상품 추천을 하는 쇼핑 도우미를 제공한다 | 실제 | 2 |

## 관측과 기타

| 식별자 | 제품 | 시연 | 구현 | 우선순위 |
| --- | --- | --- | --- | --- |
| `observability` | Workers Logs, Analytics Engine | 요청 로그와 사용자 정의 지표를 수집한다. console 지표 패널의 일부도 이것으로 만든다 | 실제 | 1 |
| `browser-rendering` | Browser Rendering | 상품 페이지 스크린샷과 주문서 PDF를 만든다 | 실제 | 3 |
| `email` | Email Routing, Email Sending | 주문 확인 메일을 보낸다 | 실제 | 3 |

## 검토할 점

- `containers`는 데모의 별도 origin으로 확정되었다. `appsec-cdn/load-balancing`, `sase-ztna/tunnel`, `network/spectrum`의 대상이 되며, 가능 여부는 [plan/README.md](../README.md) 1절의 "검증 필요"에 따라 0단계에서 확인한다.
- `agents`를 만들면 `appsec-cdn/firewall-for-ai`의 보호 대상이 된다.
