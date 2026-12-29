/** developer-platform/r2: 버킷 현황, Presigned URL 발급, storage class 전환. */
import { presignUrl, r2Credentials } from "@demo/shared/r2-presign";
import { bucketNameOf, bucketOf, type AppEnv, type BucketId } from "../../env.ts";

export type StorageClass = "Standard" | "InfrequentAccess";
export type BucketObject = {
  bucket: BucketId;
  key: string;
  size: number;
  uploaded: string;
  contentType?: string;
  storageClass: string;
};
export type BucketSummary = { objectCount: number; totalBytes: number; presignAvailable: boolean; objects: BucketObject[] };

const PRESIGN_TTL_SECONDS = 5 * 60;
/** 솔루션 정보(JSON)는 미디어가 아니므로 목록과 조작 대상에서 뺀다. */
const isHidden = (key: string) => key.endsWith("/meta.json");

export async function bucketSummary(env: AppEnv): Promise<BucketSummary> {
  const objects = [...(await listObjects(env.MEDIA, "public")), ...(await listObjects(env.PRIVATE, "private"))];
  objects.sort((a, b) => b.uploaded.localeCompare(a.uploaded));
  return {
    objectCount: objects.length,
    totalBytes: objects.reduce((sum, o) => sum + o.size, 0),
    presignAvailable: r2Credentials(env) !== undefined,
    objects,
  };
}

async function listObjects(bucket: R2Bucket, id: BucketId): Promise<BucketObject[]> {
  const objects: BucketObject[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ cursor, include: ["httpMetadata"] });
    for (const o of page.objects) {
      if (isHidden(o.key)) continue;
      objects.push({
        bucket: id,
        key: o.key,
        size: o.size,
        uploaded: o.uploaded.toISOString(),
        contentType: o.httpMetadata?.contentType,
        storageClass: o.storageClass || "Standard",
      });
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return objects;
}

export type PresignResult =
  | { ok: true; url: string; expiresAt: string }
  | { ok: false; error: "presign_unavailable" | "not_found" };

/** 5분 동안만 유효한 다운로드 URL. 비공개 버킷의 객체도 이 URL로는 R2에서 직접 받을 수 있다. */
export async function presignDownload(env: AppEnv, id: BucketId, key: string): Promise<PresignResult> {
  const credentials = r2Credentials(env);
  if (!credentials) return { ok: false, error: "presign_unavailable" };
  if (isHidden(key) || !(await bucketOf(env, id).head(key))) return { ok: false, error: "not_found" };
  return {
    ok: true,
    url: await presignUrl(credentials, bucketNameOf(env, id), "GET", key, PRESIGN_TTL_SECONDS),
    expiresAt: new Date(Date.now() + PRESIGN_TTL_SECONDS * 1000).toISOString(),
  };
}

/**
 * 객체를 같은 키로 다시 써서 storage class를 바꾼다.
 * 실제 운영에서는 라이프사이클 규칙이 하는 일을 데모에서 바로 보여주기 위한 것이다.
 */
export async function setStorageClass(env: AppEnv, id: BucketId, key: string, storageClass: StorageClass): Promise<boolean> {
  if (isHidden(key)) return false;
  const bucket = bucketOf(env, id);
  const object = await bucket.get(key);
  if (!object) return false;
  await bucket.put(key, object.body, {
    httpMetadata: object.httpMetadata,
    customMetadata: object.customMetadata,
    storageClass,
  });
  return true;
}
