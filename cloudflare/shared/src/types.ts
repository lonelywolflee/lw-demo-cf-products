/** shop-api가 돌려주는 솔루션. 미디어 경로는 MEDIA_BASE_URL 기준 절대 URL이거나 같은 origin의 경로다. */
export type Product = {
  id: string;
  name: string;
  /** 파트너가 적은 소개. 없으면 빈 문자열 */
  description: string;
  price: number;
  createdAt: string;
  imageUrl: string;
  hasVideo: boolean;
  /** 영상 재생 제한. 영상이 없어도 값은 있다. */
  playback: { signed: boolean; allowedCountries: string[] };
  /** 공개 영상의 원본 URL. 서명 URL로만 재생하는 영상은 원본을 공개하지 않으므로 없다. */
  videoUrl?: string;
  stream?: StreamInfo;
};

export type StreamInfo = {
  id: string;
  ready: boolean;
  state: string;
  /** 서명 토큰이 있어야 재생되는 영상인지 */
  signed: boolean;
  /** 재생을 허용한 국가. 비어 있으면 모든 국가 */
  allowedCountries: string[];
  /** 요청이 들어온 국가 (Cloudflare가 판별) */
  viewerCountry?: string;
  /** 허용 국가가 아니어서 토큰을 발급하지 않았는지 */
  blocked: boolean;
  tokenExpiresAt?: string;
  iframeUrl?: string;
  previewUrl?: string;
  thumbnailUrl?: string;
};

/**
 * POST /api/seller/uploads의 응답. 브라우저는 각 url에 파일을 PUT한다.
 * direct가 true면 url은 R2의 Presigned URL이고, false면 shop-api의 주소다 (Worker 경유).
 * 파일을 교체할 때는 바꿀 것만 들어 있다.
 */
export type UploadPlan = { direct: boolean; productId: string; image?: UploadTarget; video?: UploadTarget };

export type UploadTarget = { key: string; url: string };

// console-api가 돌려주는 값. console 화면과 console-api가 같은 타입을 쓴다.

export type BucketId = "public" | "private";
export type StorageClass = "Standard" | "InfrequentAccess";
export type BucketObject = {
  bucket: BucketId;
  key: string;
  /** 이 파일이 속한 솔루션의 이름 */
  name?: string;
  size: number;
  uploaded: string;
  contentType?: string;
  storageClass: string;
};
export type BucketSummary = { objectCount: number; totalBytes: number; presignAvailable: boolean; objects: BucketObject[] };

export type VideoSummary = {
  id: string;
  name?: string;
  state: string;
  pctComplete?: string;
  ready: boolean;
  /** 서명 토큰이 있어야 재생되는 영상인지 */
  signed: boolean;
  duration: number;
  sizeBytes: number;
  input: { width: number; height: number };
  created: string;
  iframeUrl?: string;
  /** 서명 재생 영상인데 재생 토큰을 발급하지 못했는지 */
  tokenFailed?: boolean;
  renditions: string[];
};

export type StreamAnalytics =
  | { available: false; reason: "not_configured" | "query_failed" }
  | { available: true; days: number; byCountry: { country: string; minutes: number }[]; byVideo: { id: string; minutes: number }[] };

export type ProbeResult = { status: number; contentType: string | null; bytes: number };
