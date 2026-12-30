/** developer-platform/r2: 버킷 현황, Presigned URL 발급, storage class 전환. */
import type { BucketId, BucketObject, BucketSummary, StorageClass } from "@demo/shared";
import { presignUrl, r2Credentials } from "@demo/shared/r2-presign";
import { bucketNameOf, bucketOf, type AppEnv } from "../../env.ts";

const PRESIGN_TTL_SECONDS = 5 * 60;
/** 솔루션 정보(JSON)는 미디어가 아니므로 목록과 조작 대상에서 뺀다. */
const isHidden = (key: string) => key.endsWith("/meta.json");

export async function bucketSummary(env: AppEnv): Promise<BucketSummary> {
  const objects = [...(await listObjects(env.MEDIA, "public")), ...(await listObjects(env.PRIVATE, "private"))];
  const names = await solutionNames(env.PRIVATE);
  for (const o of objects) o.name = names.get(o.key.split("/").slice(0, 2).join("/"));
  // storage class를 바꾸면 저장 시각이 바뀌므로, 행이 이동하지 않게 키 순서로 정렬한다.
  objects.sort((a, b) => a.bucket.localeCompare(b.bucket) || a.key.localeCompare(b.key));
  return {
    objectCount: objects.length,
    totalBytes: objects.reduce((sum, o) => sum + o.size, 0),
    presignAvailable: r2Credentials(env) !== undefined,
    objects,
  };
}

/** 솔루션 정보(products/<id>/meta.json)에서 이름을 읽어 폴더별로 반환한다. */
async function solutionNames(bucket: R2Bucket): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  // shortcut: 첫 페이지(1000개)만 읽는다. 솔루션이 그보다 많아지면 cursor로 이어 읽는다.
  const page = await bucket.list({ prefix: "products/" });
  await Promise.all(
    page.objects
      .filter((o) => isHidden(o.key))
      .map(async (o) => {
        const record = await bucket
          .get(o.key)
          .then((meta) => meta?.json<{ name?: string }>())
          .catch(() => undefined);
        if (record?.name) names.set(o.key.slice(0, -"/meta.json".length), record.name);
      }),
  );
  return names;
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
