import type { Category, Feature } from "@demo/shared";

export type Config = { shopOrigin: string; mediaBaseUrl: string; categories: Category[]; features: Feature[] };
export type BucketId = "public" | "private";
export type StorageClass = "Standard" | "InfrequentAccess";
export type BucketObject = { bucket: BucketId; key: string; size: number; uploaded: string; contentType?: string; storageClass: string };
export type BucketSummary = { objectCount: number; totalBytes: number; presignAvailable: boolean; objects: BucketObject[] };
export type Presigned = { url: string; expiresAt: string };
export type StreamAnalytics =
  | { available: false; reason: "not_configured" | "query_failed" }
  | { available: true; days: number; byCountry: { country: string; minutes: number }[]; byVideo: { id: string; minutes: number }[] };
export type ProbeResult = { status: number; contentType: string | null; bytes: number };
export type VideoSummary = {
  id: string;
  name?: string;
  state: string;
  pctComplete?: string;
  ready: boolean;
  signed: boolean;
  duration: number;
  sizeBytes: number;
  input: { width: number; height: number };
  created: string;
  iframeUrl?: string;
  renditions: string[];
};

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
