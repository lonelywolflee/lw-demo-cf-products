<div align="center">

# Cloudflare 제품 데모

**가상의 SaaS 마켓플레이스에 Cloudflare 제품을 실제로 적용하고, 공격과 방어, 지표를 한 흐름으로 보여주는 데모**

![Workers](https://img.shields.io/badge/Cloudflare-Workers-F6821F?logo=cloudflare&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-cloudflare%20v5-844FBA?logo=terraform&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)

[마켓플레이스](https://cf-demo-shop.lonelywolf.pro) · [데모 콘솔](https://cf-demo-console.lonelywolf.pro) · [기획 문서](plan/README.md)

</div>

---

## 무엇을 보여주나

고객에게 "이 기능은 이 제품으로 동작한다"를 화면과 지표로 설명하기 위한 데모입니다. 제품은 4개 카테고리로 나눠 탐색합니다.

| 카테고리 | 식별자 | 다루는 것 |
| --- | --- | --- |
| 🛡️ AppSec / CDN | `appsec-cdn` | WAF, Rate Limiting, Bot Management, Turnstile, API Shield, Cache |
| 🔐 SASE / ZTNA | `sase-ztna` | Access, Tunnel, Gateway |
| 🌐 Network | `network` | DNS, Spectrum, Magic Transit |
| ⚙️ Developer Platform | `developer-platform` | Workers, R2, Images, Stream, D1, KV, Durable Objects, Workers AI |

데모는 세 가지 화면으로 이루어집니다.

- **shop**: 가상의 SaaS 마켓플레이스 CF SaaS Marketplace. 실제 Cloudflare 제품과 Use Case 패키지를 전시하며, Cloudflare가 보호하고 가속하는 대상입니다. 실제 판매 페이지가 아닙니다.
- **console**: 발표자가 고객에게 보여주는 화면. feature마다 설명, 실시간 지표 패널, Cloudflare dashboard 링크가 있습니다.
- **attacker**: 발표자의 로컬에서 실행하는 가상 공격 도구입니다. (예정)

```mermaid
flowchart LR
    A["attacker<br/>(로컬)"] -- 공격 --> E(("Cloudflare<br/>edge"))
    U["방문자"] --> E
    E --> S["shop<br/>UI + API"]
    S --> R2[("R2")]
    S --> ST["Stream"]
    E -. 지표와 이벤트 .-> C["console"]
    C -. 링크 .-> D["Cloudflare<br/>dashboard"]
```

## 현재 상태

첫 마일스톤인 **미디어 데모**가 배포되어 있습니다. 나머지 feature는 [기획](plan/README.md) 단계입니다.

| feature | 제품 | 보여주는 것 | 상태 |
| --- | --- | --- | --- |
| `developer-platform/r2` | R2 | 공개와 비공개 버킷, Presigned URL 업로드와 다운로드, Infrequent Access 라이프사이클 | 배포됨 |
| `developer-platform/images` | Images | 원본 하나를 화면에 맞는 크기와 포맷으로 변환, 워터마크, 용량 비교 | 배포됨 |
| `developer-platform/stream` | Stream | 인코딩과 적응형 재생, 서명 토큰, 국가별 재생 제한, 시청 지표 | 배포됨 |
| `developer-platform/media-transformations` | Media Transformations | 원본 영상에서 URL만으로 썸네일과 미리보기 클립 생성 | 배포됨 |
| `sase-ztna/access-console` | Access | console 전체를 일회용 PIN 로그인으로 보호 | 배포됨 |
| `sase-ztna/access-admin` | Access | shop의 판매자 API만 로그인으로 보호 | 배포됨 |

> 배포는 끝났지만 실제 zone에서의 기능 확인(변환, Stream 재생, Presigned URL, 지표)은 진행 중입니다. 항목별 확인 상태는 [plan/README.md](plan/README.md) 6절에 있습니다.

### 미디어 시나리오

파트너가 솔루션을 등록하는 흐름 하나로 네 제품을 차례로 보여줍니다.

1. **업로드 (R2)**: 솔루션 이미지와 소개 영상을 Presigned URL로 R2에 직접 올립니다.
2. **이미지 변환 (Images)**: 목록과 상세 화면이 같은 원본을 서로 다른 크기와 포맷으로 받습니다.
3. **영상 재생 (Stream)**: 영상이 인코딩되어 네트워크 상태에 맞는 화질로 재생됩니다. 서명 재생이나 허용 국가를 지정하면 조건이 맞을 때만 재생 토큰을 발급합니다.
4. **영상 변환 (Media Transformations)**: 솔루션 카드의 썸네일과 마우스를 올렸을 때의 미리보기 클립을 원본에서 바로 만듭니다.

## 시작하기

Node.js 24와 pnpm 11이 필요합니다. 저장소 루트에서 실행합니다.

```bash
pnpm install
pnpm dev:shop        # http://localhost:5173
pnpm dev:console     # http://localhost:5174
```

두 개발 서버는 로컬 상태(`.wrangler-state/`)를 공유하므로 shop에서 올린 파일이 console에 바로 보입니다.

> **로컬에서 동작하지 않는 것**: 이미지와 영상 변환, Stream 인코딩과 재생, R2 storage class 전환, Presigned URL, Access 로그인. 화면은 원본으로 대체하거나 안내 문구를 보여줍니다. 실제 동작은 배포해야 확인할 수 있습니다.

| 명령 | 하는 일 |
| --- | --- |
| `pnpm typecheck` | 전체 타입 검사. backend는 먼저 `wrangler types`로 Env 타입을 만듭니다 |
| `pnpm test` | 전체 테스트 (vitest) |
| `pnpm build` | web 두 개 빌드 |
| `pnpm deploy:shop` | shop Worker 배포 |
| `pnpm deploy:console` | console Worker 배포 |

## 배포

Cloudflare 설정은 dashboard에서 손으로 바꾸지 않고 Terraform으로 관리합니다. 순서는 **Terraform 적용 → shop 배포 → console 배포**입니다. Access 정책이 먼저 적용되어야 하기 때문입니다.

```bash
# 1. 인프라: 버킷, 사용자 지정 도메인, CORS, 라이프사이클, 변환 설정, Access
cd cloudflare/infra/envs/demo
cp terraform.tfvars.example terraform.tfvars    # 계정 ID, zone, 허용 이메일을 채운다
export CLOUDFLARE_API_TOKEN=...                 # 셸 기록에 남지 않게 주의
terraform init
terraform plan -out=tfplan
terraform apply tfplan

# 2. Worker (저장소 루트에서, wrangler login 필요)
pnpm deploy:shop
pnpm deploy:console
```

<details>
<summary><b>API 토큰에 필요한 권한</b></summary>

- 계정: R2 편집, Access 앱과 정책 편집
- zone: Zone 읽기, Zone Settings 편집

</details>

<details>
<summary><b>선택 사항인 secret</b></summary>

없어도 동작하지만 해당 기능이 꺼집니다. `wrangler secret put`으로 넣습니다.

| secret | Worker | 없을 때 |
| --- | --- | --- |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | shop, console | 업로드가 Worker를 거치고, 다운로드 링크를 발급하지 않습니다 |
| `ANALYTICS_API_TOKEN` | console | Stream 시청 지표 대신 안내 문구가 나옵니다 |

</details>

배포 주소는 다음과 같습니다.

| 주소 | 대상 | 접근 |
| --- | --- | --- |
| `cf-demo-shop.lonelywolf.pro` | shop | 공개. `/api/seller/`만 Access |
| `cf-demo-console.lonelywolf.pro` | console | 전체 Access |
| `cf-demo-media.lonelywolf.pro` | R2 공개 버킷 | 공개 |

## 폴더 구조

```
cloudflare/
├─ web/
│  ├─ shop/                  마켓플레이스 UI
│  └─ console/               데모 콘솔 UI
├─ backend/
│  ├─ shop-api/              마켓플레이스 API. shop UI와 하나의 Worker로 묶입니다
│  └─ console-api/           지표와 feature 메타데이터. console UI와 묶입니다
├─ shared/                   web과 backend가 함께 쓰는 코드
└─ infra/
   ├─ modules/<category>/<feature>/    feature 하나가 Terraform 모듈 하나
   └─ envs/demo/             모듈을 조합하는 루트
plan/                        기획과 feature 정의
attacker/                    가상 공격 도구 (예정)
docs/                        고객 설명용 자료 (예정)
```

feature 식별자는 `<category>/<feature>` 형태이고 web, backend, infra에서 같은 이름을 씁니다. 예를 들어 `developer-platform/r2`의 Terraform은 `cloudflare/infra/modules/developer-platform/r2/`에, Worker 코드는 `src/features/developer-platform/r2.ts`에 있습니다.

## 더 읽을 것

- [plan/README.md](plan/README.md): 전체 기획, 개발 단계, 진행 상태
- [plan/features/](plan/features/): 카테고리별 feature 정의
- [AGENTS.md](AGENTS.md): 코딩 에이전트와 기여자를 위한 작업 규칙
