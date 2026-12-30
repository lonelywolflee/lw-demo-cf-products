import type {
  BucketObject,
  BucketSummary,
  Category,
  Feature,
  ProbeResult,
  StorageClass,
  StreamAnalytics,
  VideoSummary,
} from "@demo/shared";

export type { BucketObject, ProbeResult, VideoSummary };

export type Config = { shopOrigin: string; mediaBaseUrl: string; categories: Category[]; features: Feature[] };
export type Presigned = { url: string; expiresAt: string };

async function get<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `http_${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const getConfig = () => get<Config>("/api/config");
export const getBucket = () => get<BucketSummary>("/api/developer-platform/r2/summary");
export const getVideos = () => get<VideoSummary[]>("/api/developer-platform/stream/videos");
export const getStreamAnalytics = () => get<StreamAnalytics>("/api/developer-platform/stream/analytics");
export const presign = (o: BucketObject) =>
  get<Presigned>(`/api/developer-platform/r2/presign?bucket=${o.bucket}&key=${encodeURIComponent(o.key)}`);
export const setStorageClass = (o: BucketObject, storageClass: StorageClass) =>
  get<{ ok: true }>("/api/developer-platform/r2/storage-class", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bucket: o.bucket, key: o.key, storageClass }),
  });
/** 변환 패널은 공개 버킷의 객체만 원본으로 쓸 수 있다. */
export const getPublicObjects = () => getBucket().then((b) => b.objects.filter((o) => o.bucket === "public"));
export const probe = (url: string, accept?: string) =>
  get<ProbeResult>(`/api/probe?url=${encodeURIComponent(url)}${accept ? `&accept=${encodeURIComponent(accept)}` : ""}`);

/** 버킷 키를 shop이 제공하는 미디어 URL로 바꾼다. */
export function mediaSource(config: Config, key: string): string {
  const base = config.mediaBaseUrl ? config.mediaBaseUrl.replace(/\/$/, "") : `${config.shopOrigin}/media`;
  return `${base}/${key}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** 선택 목록에 보여줄 이름. 솔루션 이름이 있으면 파일 이름과 함께 쓴다. */
export const objectLabel = (o: BucketObject) => (o.name ? `${o.name} · ${o.key.slice(o.key.lastIndexOf("/") + 1)}` : o.key);
