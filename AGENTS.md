# AGENTS.md

이 저장소에서 작업하는 코딩 에이전트를 위한 안내서다. `CLAUDE.md`는 이 파일을 가져오기만 하므로, 지침은 모두 여기에 적는다.

## 프로젝트 목적

Cloudflare 전체 제품을 실제로 적용한 데모 서비스다. 고객에게 dashboard와 함께 보여주는 것이 목적이므로, 모든 기능은 "고객 앞에서 설명할 수 있는 단위"로 만든다.

제품은 아래 4가지 카테고리로 나눠서 볼 수 있어야 한다. 카테고리는 UI 탐색, 모듈 구분, 문서 구성에 공통으로 쓰는 1차 분류다.

| 카테고리 | 식별자 |
| --- | --- |
| AppSec / CDN | `appsec-cdn` |
| SASE / ZTNA | `sase-ztna` |
| Network | `network` |
| Developer Platform | `developer-platform` |

## 현재 상태와 진행 순서

첫 마일스톤(미디어 데모)은 `lonelywolf.pro`에 배포되어 있다. 실제 zone에서의 기능 확인(변환, Stream 재생, Presigned URL, 지표)은 아직이며 남은 일은 [plan/README.md](plan/README.md) 6절에 있다. 나머지 feature는 기획 단계다. 순서는 다음과 같고, 앞 단계가 끝나기 전에 다음 단계로 넘어가지 않는다.

1. `plan/`에서 전체 계획을 사용자와 함께 기획한다.
2. feature를 정의한다. feature마다 카테고리, 대상 Cloudflare 제품, 시연 시나리오를 적는다.
3. 정의된 feature 단위로 개발한다.

`plan/`에 정의되지 않은 feature는 구현하지 않는다. 필요해 보이면 먼저 plan에 추가할지 사용자에게 제안한다.

기획의 기준 문서는 [plan/README.md](plan/README.md)이고, feature는 `plan/features/<category>.md`에 정의한다. plan 문서에서 "제안"이나 "후보"로 표시된 내용은 아직 확정이 아니므로 구현 근거로 쓰지 않는다.

## 확정된 결정

- 데모 컨셉은 가상의 SaaS 마켓플레이스 "CF SaaS Marketplace"다. 실제 Cloudflare 제품과 Use Case 패키지를 전시하며, 제품 소개 자료로도 쓴다. 실제 판매 페이지가 아닌 데모용 가상 서비스라는 표시를 shop의 모든 화면에 둔다 (헤더와 푸터). 화면을 추가할 때 이 표시가 빠지지 않게 한다.
- 계정은 Enterprise다. AppSec/CDN, SASE/ZTNA, Developer Platform은 실제로 구성하고, Network는 가능한 것만 실제로 구성하며 나머지는 아키텍처 설명과 모의 데이터로 보여준다.
- dashboard는 데모 UI 안의 feature별 실시간 지표 패널과 Cloudflare dashboard 링크를 함께 제공한다.
- web은 React + Vite를 Workers static assets로 배포한다. backend는 Workers, infra는 Terraform이다.
- 별도 origin은 Cloudflare Containers로 둔다. Load Balancing, Tunnel, Spectrum의 origin으로 쓸 수 있는지는 아직 검증되지 않았으므로 0단계에서 먼저 시험한다.
- Access의 IdP는 일회용 PIN이고, console도 Access로 보호한다.
- zone은 `lonelywolf.pro`이고 서브도메인은 `cf-demo-<이름>` 형식이다 (`cf-demo-shop`, `cf-demo-console`, `cf-demo-media`).
- UI는 한국어 / 영어 전환을 지원한다. 화면 문구는 코드에 직접 쓰지 않고 언어별 리소스로 분리한다.

## 폴더 구조

```
cloudflare/
  web/
    shop/                 마켓플레이스 UI. 보호 대상이자 공격 대상
    console/              고객에게 보여주는 데모 콘솔 UI
  backend/
    shop-api/             마켓플레이스 API
    console-api/          지표 조회, feature 메타데이터
    origin/               Containers로 실행하는 별도 origin
    features/<category>/<feature>/   feature 전용 Worker가 필요할 때만
  infra/
    modules/<category>/<feature>/    feature 하나가 Terraform 모듈 하나
    envs/demo/            모듈을 조합하는 루트
attacker/                 가상 공격을 실행하는 로컬 웹 프로그램
  web/                    시나리오 선택과 결과 UI
  scripts/<category>/<feature>/      feature와 짝을 이루는 공격 스크립트
docs/<category>/<feature>.md         고객 설명용 자료
plan/                     기획과 feature 정의
```

`cloudflare/shared/`(web과 backend가 함께 쓰는 코드)도 있다.

시연의 기본 흐름은 "attacker에서 공격 실행 → console에서 차단과 지표 확인 → Cloudflare dashboard에서 실제 이벤트 확인"이다. console은 4개 카테고리로 feature를 탐색하게 하고, feature마다 설명, 지표 패널, Cloudflare dashboard 링크를 둔다.

첫 마일스톤은 2026-12-15 ~ 17 중 하루(미확정)에 있을 데모에 쓸 미디어 시나리오(R2, Images, Stream, Media Transformations)이며 다른 작업보다 먼저 한다. 범위는 [plan/README.md](plan/README.md) 6절에 있다. 그 뒤의 개발 순서는 기반 → AppSec/CDN → Developer Platform → SASE/ZTNA → Network다. 단계별 완료 기준은 [plan/README.md](plan/README.md) 5절에 있다.

## 모듈화 원칙

- 설명 가능한 기능 하나가 모듈 하나다. 고객에게 따로 보여줄 수 있는 기능은 따로 떼어낸다.
- feature 식별자는 `<category>/<feature>`이고 web, backend, infra, attacker, docs에서 같은 이름을 쓴다.
- Cloudflare 설정은 dashboard에서 손으로 바꾸지 않고 `cloudflare/infra/`의 Terraform으로 관리한다. 데모를 다시 만들 수 있어야 하기 때문이다.
- 공격 시나리오(`attacker/`)는 그것이 보여주려는 방어 feature와 짝을 이루게 하고, 어느 feature를 시연하는지 명시한다.

## attacker 제약

`attacker/`는 로컬에서만 실행하는 프로그램이며 배포하지 않는다. 공격 대상은 이 데모가 소유한 zone과 엔드포인트로 한정하고, 대상 주소는 코드에 고정하지 않고 설정으로 받되 허용 목록 밖의 대상은 거부하게 만든다.

## Git 규칙

gitflow를 따른다. `main`은 배포된 상태, `develop`은 통합 브랜치다.

- 작업은 `develop`에서 `feature/<이름>` 브랜치를 따서 하고, 끝나면 `develop`에 `--no-ff`로 병합한다. `main`과 `develop`에 직접 커밋하지 않는다.
- 커밋 하나는 목적 하나만 담는다. 여러 목적이 섞였으면 커밋을 나눈다.
- 커밋 메시지는 `<type>(<scope>): <요약>` 형식이다. type은 `feat`(기능), `fix`(버그 수정), `docs`(문서), `chore`(설정, 빌드, 의존성) 중 하나다. scope는 `shop`, `shop-api`, `console`, `console-api`, `shared`, `infra`처럼 바뀐 영역을 적고, 저장소 전체에 걸치면 생략한다.
- push와 `main` 병합은 사용자가 요청할 때만 한다.

## 명령어

pnpm 워크스페이스다. 저장소 루트에서 실행한다.

```bash
pnpm install
pnpm dev:shop        # shop UI + shop-api, http://localhost:5173
pnpm dev:console     # console UI + console-api, http://localhost:5174
pnpm typecheck       # 전체 타입 검사. backend는 먼저 wrangler types로 Env 타입을 만든다
pnpm test            # 전체 테스트 (vitest)
pnpm build           # web 두 개 빌드
pnpm --filter @demo/shared exec vitest run src/media-url.test.ts   # 테스트 파일 하나만
```

`wrangler.jsonc`의 바인딩이나 vars를 바꾸면 `pnpm typecheck`를 다시 돌려 `worker-configuration.d.ts`를 갱신한다. 이 파일은 커밋하지 않는다.

Terraform은 `cloudflare/infra/envs/demo/`에서 실행하고, 인증은 `CLOUDFLARE_API_TOKEN` 환경 변수로 받는다. 변수는 `terraform.tfvars.example`을 복사한 `terraform.tfvars`(커밋하지 않음)에 적는다.

배포는 Terraform을 먼저 적용한 뒤에 한다. console은 Access 정책이 적용된 뒤에만 배포한다.

```bash
cd cloudflare/infra/envs/demo && terraform init && terraform apply
pnpm deploy:shop       # https://cf-demo-shop.lonelywolf.pro
pnpm deploy:console    # https://cf-demo-console.lonelywolf.pro (Access 뒤)
```

## 구조에서 알아둘 점

- **Worker는 두 개다.** `web/shop`의 Vite 빌드가 `backend/shop-api`의 `wrangler.jsonc`를 읽어 UI와 API를 하나의 Worker(`cf-demo-shop`)로 묶는다. console도 같은 방식으로 `cf-demo-console`이 된다. 바인딩은 backend 쪽 `wrangler.jsonc`에만 적는다.
- **로컬과 배포 설정이 나뉜다.** 각 `wrangler.jsonc`의 최상위는 로컬 개발용이고 `env.production`이 배포용이다. 바인딩과 vars는 환경에 상속되지 않으므로 바꿀 때 두 곳을 함께 고친다. 호스트 이름(`cf-demo-shop`, `cf-demo-console`, `cf-demo-media`)은 `wrangler.jsonc`와 Terraform의 `subdomain_prefix`가 같은 값을 가리켜야 한다.
- **버킷은 두 개다.** `MEDIA`(공개, 사용자 지정 도메인으로 제공)와 `PRIVATE`(서명 재생 영상의 원본, 상품 정보 JSON)다. 공개하면 안 되는 것을 `MEDIA`에 두지 않는다.
- **secret이 없어도 동작해야 한다.** `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`가 없으면 업로드는 Worker를 거치고 Presigned URL 발급은 501을 돌려준다. `ANALYTICS_API_TOKEN`이 없으면 Stream 지표 대신 안내 문구가 나온다. 로컬은 항상 이 상태다. secret의 타입은 각 backend의 `src/env.ts`에 적는다.
- **console-api는 버킷을 바꾸는 API를 가진다.** Access 없이 배포하지 않는다.
- **shop에서 쓰기 API는 `/api/seller/*` 아래에만 둔다.** 이 경로는 Access(`sase-ztna/access-admin`)로 보호하고 나머지는 공개다. Access는 경로 단위로만 걸 수 있으므로, 로그인이 필요한 API를 다른 경로에 만들지 않는다. Worker는 Access 토큰을 직접 검증하지 않으므로 두 Worker 모두 `workers.dev` 주소를 꺼 둔다.
- **로컬 상태를 공유한다.** 두 개발 서버가 `.wrangler-state/`를 함께 쓰므로 shop에서 올린 파일이 console에 바로 보인다.
- **`cloudflare/shared/`**는 feature 목록(`features.ts`), 변환 URL 생성(`media-url.ts`), 재생 국가 규칙(`playback.ts`)을 둔다. Presigned URL 생성은 backend만 쓰므로 `@demo/shared/r2-presign`으로 따로 가져온다. `features.ts`는 `plan/features/`의 1차 범위와 일치해야 하고, console은 이 목록으로 화면을 만든다. 패널을 추가할 때는 `web/console/src/main.tsx`의 `panels`에 feature 식별자로 등록하고 `status`를 `ready`로 바꾼다.
- **로컬에서는 변환이 동작하지 않는다.** `/cdn-cgi/image/`는 404, `/cdn-cgi/media/`는 원본으로 리다이렉트되고, Stream은 인코딩 없이 자리표시 주소(`customer-placeholder`)를 돌려주고, R2는 storage class를 바꿔도 `Standard`로 보인다. UI는 이 경우 원본으로 대체하거나 안내 문구를 보여준다. 실제 동작은 변환을 켠 zone에 배포해야 확인할 수 있다.
- **화면 문구**는 각 web 앱의 `src/strings.ts`에만 둔다. shop의 제품과 패키지 소개는 `src/catalog.ts`에 둔다. 실제 제품을 소개하는 자료이므로 사실만 적고, 가격이나 고객 사례를 지어내지 않는다.
- **shop의 이름이 두 가지다.** 화면에서는 제품(catalog의 Cloudflare 제품)과 파트너 솔루션(등록된 것)을 구분하지만, API와 타입에서는 파트너 솔루션을 여전히 `product`(`/api/products`, `Product`)라고 부른다.
- **의존성 버전**: pnpm이 공개된 지 얼마 안 된 버전을 막으면 예외로 등록하지 말고 버전 범위를 낮춘다.
