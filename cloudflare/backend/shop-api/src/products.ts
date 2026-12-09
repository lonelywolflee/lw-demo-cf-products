/**
 * 상품 저장소. 첫 마일스톤에서는 D1 없이 비공개 버킷에 메타데이터(JSON)를 둔다.
 * developer-platform/d1을 만들 때 이 모듈만 바꾸면 된다.
 */
import type { Product } from "@demo/shared";
import type { AppEnv } from "./env.ts";
import { mediaUrlFor } from "./features/developer-platform/r2.ts";
import { streamInfo, type PlaybackPolicy } from "./features/developer-platform/stream.ts";

export type ProductRecord = {
  id: string;
  name: string;
  price: number;
  createdAt: string;
  /** 공개 버킷의 키 */
  imageKey: string;
  /** 공개 영상은 공개 버킷, 서명 재생 영상은 비공개 버킷의 키 */
  videoKey?: string;
  streamId?: string;
  playback: PlaybackPolicy;
  /** Stream이 비공개 원본을 가져갈 때 쓰는 일회용 값. 인코딩이 끝나면 지운다. */
  ingestToken?: string;
};

const metaKey = (id: string) => `products/${id}/meta.json`;

export async function saveProduct(bucket: R2Bucket, record: ProductRecord): Promise<void> {
  await bucket.put(metaKey(record.id), JSON.stringify(record), {
    httpMetadata: { contentType: "application/json" },
  });
}

export async function getProduct(bucket: R2Bucket, id: string): Promise<ProductRecord | undefined> {
  const object = await bucket.get(metaKey(id));
  return object ? await object.json<ProductRecord>() : undefined;
}

export async function listProducts(bucket: R2Bucket): Promise<ProductRecord[]> {
  const records: ProductRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: "products/", cursor });
    const metas = page.objects.filter((o) => o.key.endsWith("/meta.json"));
    const loaded = await Promise.all(metas.map((o) => bucket.get(o.key).then((b) => b?.json<ProductRecord>())));
    records.push(...loaded.filter((r): r is ProductRecord => r !== undefined));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** @param viewer 넘기면 Stream 재생 정보를 함께 만든다. 목록에서는 넘기지 않는다. */
export async function toProduct(env: AppEnv, record: ProductRecord, viewer?: { country: string | undefined }): Promise<Product> {
  return {
    id: record.id,
    name: record.name,
    price: record.price,
    createdAt: record.createdAt,
    imageUrl: mediaUrlFor(env.MEDIA_BASE_URL, record.imageKey),
    hasVideo: record.videoKey !== undefined,
    videoUrl: record.videoKey && !record.playback.signed ? mediaUrlFor(env.MEDIA_BASE_URL, record.videoKey) : undefined,
    stream:
      viewer && record.streamId ? await streamInfo(env.STREAM, record.streamId, record.playback, viewer.country) : undefined,
  };
}
