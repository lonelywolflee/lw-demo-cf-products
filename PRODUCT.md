# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

발표자가 화면을 조작하고, 고객사의 기술 담당자와 의사결정자가 함께 보면서 설명을 듣는다. 화면은 대부분 회의실 디스플레이나 화면 공유로 전달되므로, 조작하는 사람과 읽는 사람이 다르다.

- 발표자는 Cloudflare 제품을 잘 알고 있으며, 설명 순서에 맞춰 화면을 빠르게 전환해야 한다.
- 고객은 화면을 직접 조작하지 않는다. 지금 어떤 제품이 어떤 동작을 하고 있는지를 발표자의 설명과 화면만으로 이해해야 한다.

## Product Purpose

Cloudflare 제품을 실제로 적용한 데모 서비스다. 고객에게 "이 기능은 이 제품으로 동작한다"는 점을 화면과 지표로 설명하는 것이 목적이다. 제품 소개 자료로도 쓴다.

화면은 두 가지다.

- **shop** (`cloudflare/web/shop`): 가상의 SaaS 마켓플레이스 "CF SaaS Marketplace". 실제 Cloudflare 제품과 Use Case 패키지를 전시하고, 파트너가 등록한 솔루션을 이미지와 영상으로 보여준다. Cloudflare가 보호하고 가속하는 대상이다. 공개되어 있다.
- **console** (`cloudflare/web/console`): 발표자가 고객에게 보여주는 데모 콘솔. feature마다 설명, 실시간 지표 패널, Cloudflare dashboard 링크를 제공한다. Access 로그인 뒤에 있다.

고객이 설명을 들은 뒤 각 기능이 어느 제품으로 동작하는지 구분할 수 있으면 성공이다.

## Positioning

설명용 목업이 아니다. 실제 zone에 Cloudflare 제품을 구성해 동작시키고, 그 결과를 데모 화면의 지표와 Cloudflare dashboard의 실제 이벤트로 함께 확인할 수 있다. 실제로 구성하지 못한 부분은 아키텍처 설명과 모의 데이터라는 점을 화면에 밝힌다.

## Operating Context

- 시연의 기본 흐름은 "attacker에서 공격 실행 → console에서 차단과 지표 확인 → Cloudflare dashboard에서 실제 이벤트 확인"이다. attacker는 발표자의 로컬에서만 실행하는 도구이며 아직 만들지 않았다.
- 제품은 4개 카테고리로 탐색한다: AppSec / CDN, SASE / ZTNA, Network, Developer Platform.
- 발표 중에는 shop, console, Cloudflare dashboard를 번갈아 보여준다.
- 현재 동작하는 범위는 미디어 시나리오(R2, Images, Stream, Media Transformations)와 Access다. 나머지 feature는 기획 단계이며 범위는 `plan/`에 있다.

## Capabilities and Constraints

- shop의 모든 화면에는 실제 판매 페이지가 아닌 데모용 가상 서비스라는 표시가 있어야 한다 (헤더와 푸터).
- shop의 제품과 패키지 소개는 실제 제품을 다루므로 사실만 적는다. 가격, 고객 사례, 수치를 지어내지 않는다.
- 화면 문구는 각 앱의 `src/strings.ts`에, shop의 제품과 패키지 소개는 `src/catalog.ts`에 있다. 문구를 코드에 직접 쓰지 않는다.
- 현재 언어는 한국어뿐이고, 한국어 / 영어 전환을 지원할 계획이다.
- 용어: 화면에서는 "제품"(Cloudflare 제품)과 "파트너 솔루션"(파트너가 등록한 것)을 구분한다. 쓰기 기능은 "파트너 관리"에만 있다.
- 로컬 개발 환경에서는 이미지와 영상 변환이 동작하지 않아 원본이나 안내 문구로 대체된다.
- React + Vite로 만들고 Workers static assets로 배포한다. 해시 라우팅을 쓰는 SPA다.

## Brand Commitments

- 서비스 이름은 "CF SaaS Marketplace"다. 가상의 서비스이며 Cloudflare의 공식 판매 채널처럼 보이면 안 된다.
- 문구는 한국어 합쇼체로 쓰고, 업계 용어를 그대로 사용한다. 구호 같은 제목과 과장된 표현을 쓰지 않는다.

## Evidence on Hand

- 제품과 패키지 소개: `cloudflare/web/shop/src/catalog.ts`
- 화면 문구: `cloudflare/web/shop/src/strings.ts`, `cloudflare/web/console/src/strings.ts`
- feature 목록: `cloudflare/shared/src/features.ts`
- 기획과 feature 정의: `plan/README.md`, `plan/features/`
- 배포된 화면: https://cf-demo-shop.lonelywolf.pro, https://cf-demo-console.lonelywolf.pro
- 없는 것: 가격, 고객 사례, 추천사, 성능 벤치마크. 만들어 넣지 않는다.

## Product Principles

1. 화면의 각 요소는 고객 앞에서 설명할 수 있어야 한다. 어느 제품이 무엇을 하는지 화면에서 드러나게 한다.
2. 실제 동작과 모의 데이터를 화면에서 구분한다.
3. 조작하는 사람과 보는 사람이 다르다는 점을 기준으로 삼는다. 멀리서 보거나 화면 공유로 봐도 읽을 수 있어야 한다.
4. 데모용 가상 서비스라는 점을 감추지 않는다.

## Accessibility & Inclusion

WCAG 2.2 AA를 기준으로 한다.
