/** 화면 문구. 언어 전환을 넣을 때 이 파일을 언어별로 나눈다. 제품과 패키지 소개는 catalog.ts에 있다. */
export const t = {
  brand: "CF SaaS Marketplace",
  // 데모 표시. 모든 화면의 헤더와 푸터에 나온다.
  demoNotice: "데모용 가상 서비스입니다. 실제 판매 페이지가 아니며 주문과 결제가 이루어지지 않습니다.",
  demoNoticeShort: "데모용 가상 서비스 · 실제 판매 페이지가 아닙니다",
  skip: "본문으로 건너뛰기",
  menu: "메뉴",

  navPackages: "패키지",
  navProducts: "제품",
  navSolutions: "파트너 솔루션",
  navArch: "사이트 구성",
  navSell: "파트너 등록",

  loading: "불러오는 중입니다",
  loadFailed: "불러오지 못했습니다. 잠시 뒤 다시 시도해주세요.",
  notFound: "찾을 수 없는 페이지입니다.",
  backHome: "처음 화면으로",

  // 랜딩
  heroTitle: "Cloudflare 제품을 Use Case 패키지로 살펴보는 마켓플레이스",
  heroLead: "보안, Zero Trust, 네트워크, 개발자 플랫폼 제품을 해결하려는 과제별로 묶었습니다. 패키지마다 요청이 어떤 제품을 어떤 순서로 거치는지 보여줍니다.",
  heroFact: (products: number, packages: number, categories: number) => `제품 ${products}개 · 패키지 ${packages}개 · ${categories}개 분야`,
  seePackages: "패키지 보기",
  seeProducts: "제품 둘러보기",
  framePath: (id: string) => `packages / ${id}`,
  liveHere: "이 사이트에 적용됨",

  packagesTitle: "해결하려는 과제에서 시작하는 패키지",
  packagesLead: "제품 이름을 몰라도 상황에 맞는 패키지를 고르면 필요한 제품 구성을 볼 수 있습니다.",
  allPackages: (n: number) => `패키지 ${n}개 모두 보기`,
  productCount: (n: number) => `제품 ${n}개`,

  productsTitle: "네 분야의 Cloudflare 제품",
  productsLead: "제품마다 주요 기능, 제공 형태, 쓰는 상황, 비용 발생 단위, 사용 사례를 정리했습니다.",
  allProducts: (n: number) => `제품 ${n}개 모두 보기`,

  builtTitle: "이 사이트가 곧 데모입니다",
  builtLead: "지금 보고 있는 화면도 Cloudflare 제품으로 동작합니다. 아래 제품은 이 사이트에 실제로 적용되어 있습니다.",

  solutionsTitle: "파트너가 등록한 솔루션",
  solutionsLead: "이미지와 소개 영상을 올리면 R2에 저장되고, Images와 Stream이 화면에 맞게 변환해 보여줍니다.",
  solutionsEmpty: "아직 등록된 솔루션이 없습니다. 파트너 등록에서 솔루션을 등록하면 여기에 표시됩니다.",
  allSolutions: "파트너 솔루션 모두 보기",
  hasVideo: "영상",
  virtualPrice: (n: number) => `월 ${n.toLocaleString("ko-KR")}원 (가상 가격)`,

  closeTitle: "패키지부터 살펴보세요",

  // 패키지
  packagesPageTitle: "Use Case 패키지",
  packagesPageLead: "패키지마다 요청이 어떤 제품을 어떤 순서로 거치는지 경로로 보여줍니다.",
  fitLabel: "이런 경우에 적합합니다",
  outcomesTitle: "이 구성으로 할 수 있는 일",
  includedTitle: "포함된 제품",
  otherPackages: "다른 패키지",
  hub: "Cloudflare",
  diagramNote: "경로를 단순화한 개념도입니다. 양방향 화살표는 요청을 보내고 응답을 받는 관계이고, 한 방향 화살표는 업로드나 복사처럼 데이터를 넘기기만 하는 관계입니다. 실제 검사 순서와 구성은 설정에 따라 달라집니다.",

  // 사이트 구성
  archEyebrow: "실제 구성도",
  archTitle: "이 사이트는 이렇게 만들어졌습니다",
  archLead: "지금 보고 있는 CF SaaS Marketplace가 어떤 Cloudflare 제품으로 동작하는지, 실제 호스트 이름과 자원 이름으로 보여줍니다. 서버는 한 대도 없습니다.",
  archMapLabel: "이 사이트의 구성도",
  archZone: "zone",
  archTraceLabel: "구성도에서 볼 경로",
  archTraceAll: "전체",
  archTraceHint: "경로를 고르면 그 요청이 지나가는 상자와 순서가 표시됩니다.",
  archTraceShow: "구성도에서 보기",
  archMapNote: "상자 하나가 실제로 만들어져 있는 자원 하나이고, 누르면 제품 설명으로 이동합니다. 이 그림에 없는 제품은 카탈로그에 소개만 되어 있고 이 사이트에는 적용하지 않았습니다.",
  archScenariosTitle: "요청이 지나가는 길",
  archScenariosLead: "이 사이트에서 실제로 일어나는 다섯 가지 일을 요청 경로로 따라갑니다.",
  archDefsTitle: "구성은 모두 코드에 있습니다",
  archDefsLead: "Cloudflare 설정은 dashboard에서 손으로 바꾸지 않고 Terraform과 wrangler 설정 파일로 관리합니다. 그래서 같은 데모를 처음부터 다시 만들 수 있습니다.",
  archSee: "구성도 보기",

  // 제품
  productsPageTitle: "제품 카탈로그",
  productsPageLead: "분야를 골라 제품을 살펴보세요.",
  filterAll: "전체",
  pointsTitle: "주요 기능",
  factsTitle: "한눈에 보기",
  formTitle: "제공 형태",
  whenTitle: "이럴 때 씁니다",
  billingTitle: "비용 발생 단위",
  billingNote: "무엇을 기준으로 비용이 발생하는지만 적었습니다. 단가, 무료 제공량, 요금제별 포함 여부는 공식 문서와 계약에서 확인하세요.",
  useCaseTitle: "사용 사례",
  usedHereTitle: "이 사이트에서의 사용처",
  openDocs: "공식 문서 보기",
  inPackages: "이 제품이 포함된 패키지",
  inNoPackage: "이 제품이 포함된 패키지가 아직 없습니다.",

  // 파트너 솔루션
  solutionsPageTitle: "파트너 솔루션",
  solutionsPageLead: "파트너가 등록한 가상의 솔루션입니다. 카드에 마우스를 올리면 소개 영상의 미리보기가 재생됩니다.",
  back: "파트너 솔루션 목록",
  videoTitle: "소개 영상",
  videoEncoding: "영상을 인코딩하고 있습니다. 잠시 뒤 새로고침하면 재생됩니다.",
  videoOriginal: "Stream에 등록되지 않아 원본 영상을 재생합니다.",
  videoBlocked: "이 영상은 현재 접속한 국가에서 재생할 수 없습니다.",
  videoSignedUnavailable: "서명 재생 영상입니다. Stream 인코딩이 끝나야 재생할 수 있고, 원본은 공개되지 않습니다.",
  signedBadge: "서명 재생",
  allCountries: "모든 국가에서 재생",
  allowedCountries: (codes: string[]) => `허용 국가 ${codes.join(", ")}`,
  viewerCountry: (code: string) => `접속 국가 ${code}`,
  tokenExpires: (at: Date) => `토큰 만료 ${at.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}`,

  // 파트너 등록
  sellTitle: "파트너 솔루션 등록",
  sellHint: "이미지와 영상 원본은 R2에 저장되고, 영상은 Stream에도 등록됩니다. 등록한 내용은 데모용이며 실제로 판매되지 않습니다.",
  sellLoginHint: "솔루션 등록은 파트너만 할 수 있습니다. Cloudflare Access로 로그인해주세요.",
  sellLogin: "파트너로 로그인",
  sellSignedInAs: (email: string) => `${email}(으)로 로그인했습니다.`,
  fieldName: "솔루션 이름",
  fieldPrice: "월 가격 (원, 가상)",
  fieldImage: "대표 이미지",
  fieldVideo: "소개 영상 (선택, MP4, 100MB 이하)",
  playbackTitle: "영상 재생 제한 (선택)",
  fieldSigned: "서명 토큰이 있어야만 재생",
  fieldCountries: "재생 허용 국가 (ISO 코드, 쉼표로 구분)",
  playbackHint: "국가를 지정하면 서명 재생이 함께 켜지고, 원본은 비공개 버킷에 저장됩니다.",
  submit: "솔루션 등록",
  submitting: "올리는 중입니다",
  submitFailed: "등록하지 못했습니다",

  // 푸터
  footPackages: "패키지",
  footCategories: "분야",
  footDemo: "데모",
  trademark: "Cloudflare와 제품 이름은 Cloudflare, Inc.의 상표입니다.",
};

export const errorText: Record<string, string> = {
  invalid_fields: "솔루션 이름과 가격을 확인해주세요.",
  image_required: "대표 이미지를 선택해주세요.",
  image_too_large: "이미지는 20MB 이하만 올릴 수 있습니다.",
  invalid_video: "영상 파일 형식을 확인해주세요.",
  invalid_countries: "국가는 KR, JP처럼 두 글자 코드로 적어주세요.",
  upload_failed: "파일을 R2에 올리지 못했습니다. 다시 시도해주세요.",
  upload_missing: "올린 파일을 찾지 못했습니다. 다시 시도해주세요.",
  video_too_large: "영상은 100MB 이하만 올릴 수 있습니다.",
};
