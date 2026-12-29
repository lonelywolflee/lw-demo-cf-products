/**
 * developer-platform/r2: 업로드 경로 두 가지. 브라우저는 어느 쪽이든 받은 주소에 파일을 PUT한다.
 *  - 직접 업로드: Presigned URL로 R2에 바로 올린다 (R2 API 키가 설정된 경우).
 *  - Worker 경유: 이 Worker가 요청 본문을 R2로 그대로 전달한다 (로컬과 키가 없는 환경).
 */
import type { UploadPlan } from "@demo/shared";
import { presignUrl, r2Credentials } from "@demo/shared/r2-presign";
import type { AppEnv } from "./env.ts";

/** Media Transformations의 입력 제한(100MB)에 맞춘다. */
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const PRESIGN_TTL_SECONDS = 5 * 60;

export type FileInfo = { name: string; type: string; size: number };

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/**
 * 파일을 교체할 때 키에 붙이는 값. 같은 키에 덮어쓰면 CDN 캐시와 변환 캐시가 이전 파일을 계속 내주므로,
 * 교체할 때마다 키를 바꾼다.
 */
export const newRevision = () => crypto.randomUUID().slice(0, 8);
const suffix = (revision?: string) => (revision ? `-${revision}` : "");
export const imageKeyFor = (id: string, ext: string, revision?: string) => `products/${id}/image${suffix(revision)}.${ext}`;
export const videoKeyFor = (id: string, ext: string, revision?: string) => `videos/${id}/source${suffix(revision)}.${ext}`;
export const isImageKey = (id: string, key: string) =>
  new RegExp(`^products/${id}/image(-[0-9a-f]{8})?\\.[a-z0-9]{1,5}$`).test(key);
export const isVideoKey = (id: string, key: string) =>
  new RegExp(`^videos/${id}/source(-[0-9a-f]{8})?\\.[a-z0-9]{1,5}$`).test(key);

export function extension(name: string, fallback: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  return ext && /^[a-z0-9]{1,5}$/.test(ext) ? ext : fallback;
}

/**
 * 파일 정보만으로 판단할 수 있는 오류. 없으면 undefined.
 * @param imageRequired 등록할 때는 이미지가 반드시 있어야 한다. 교체할 때는 바꿀 것만 온다.
 */
export function fileError(image: FileInfo | undefined, video: FileInfo | undefined, imageRequired = true): string | undefined {
  if (!image && !imageRequired) {
    if (!video) return "invalid_fields";
  } else {
    if (!image || !image.type.startsWith("image/")) return "image_required";
    if (image.size > MAX_IMAGE_BYTES) return "image_too_large";
  }
  if (video && !video.type.startsWith("video/")) return "invalid_video";
  if (video && video.size > MAX_VIDEO_BYTES) return "video_too_large";
  return undefined;
}

/** @param existing 이미 등록된 솔루션의 파일을 교체할 때 그 id와 새 키에 붙일 값 */
export async function planUpload(
  env: AppEnv,
  signed: boolean,
  image: FileInfo | undefined,
  video: FileInfo | undefined,
  existing?: { id: string; revision: string },
): Promise<UploadPlan> {
  const credentials = r2Credentials(env);
  const productId = existing?.id ?? crypto.randomUUID();
  const revision = existing?.revision;
  const target = async (isPrivate: boolean, key: string) => ({
    key,
    url: credentials
      ? await presignUrl(credentials, isPrivate ? env.PRIVATE_BUCKET_NAME : env.MEDIA_BUCKET_NAME, "PUT", key, PRESIGN_TTL_SECONDS)
      : `${WORKER_UPLOAD_PATH}${isPrivate ? "private" : "public"}/${key}`,
  });
  return {
    direct: credentials !== undefined,
    productId,
    image: image ? await target(false, imageKeyFor(productId, extension(image.name, "jpg"), revision)) : undefined,
    video: video ? await target(signed, videoKeyFor(productId, extension(video.name, "mp4"), revision)) : undefined,
  };
}

/** Worker 경유 업로드의 주소는 이 경로 뒤에 버킷(public | private)과 키가 붙는다. */
export const WORKER_UPLOAD_PATH = "/api/seller/uploads/";

/**
 * Worker 경유 업로드를 받을 수 있는지 확인한다. 받을 수 없으면 HTTP 상태 코드를 돌려준다.
 * 형식은 여기서 보지 않는다. 등록할 때 verifyUploaded가 확인한다.
 */
export function workerUploadError(isPrivate: boolean, key: string, contentLength: number): 400 | 413 | undefined {
  const id = key.split("/")[1] ?? "";
  const image = UUID.test(id) && isImageKey(id, key);
  const video = UUID.test(id) && isVideoKey(id, key);
  // 이미지는 공개 버킷에만 둔다.
  if (!(video || (image && !isPrivate))) return 400;
  if (!(contentLength > 0)) return 400;
  return contentLength > (image ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES) ? 413 : undefined;
}

/** 직접 올린 객체가 실제로 있고 형식과 크기가 맞는지 확인한다. 맞지 않으면 지우고 오류 코드를 돌려준다. */
export async function verifyUploaded(bucket: R2Bucket, key: string, kind: "image" | "video"): Promise<string | undefined> {
  const head = await bucket.head(key);
  if (!head) return "upload_missing";
  const typeOk = head.httpMetadata?.contentType?.startsWith(`${kind}/`) ?? false;
  const sizeOk = head.size > 0 && head.size <= (kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES);
  if (typeOk && sizeOk) return undefined;
  await bucket.delete(key);
  return !typeOk ? (kind === "image" ? "image_required" : "invalid_video") : `${kind}_too_large`;
}
