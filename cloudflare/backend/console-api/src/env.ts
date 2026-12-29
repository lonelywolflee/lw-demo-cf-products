import type { BucketId } from "@demo/shared";

/** wrangler types가 만드는 Env에 secret을 더한다. secret은 설정하지 않을 수 있다. */
export type AppEnv = Env & { R2_ACCESS_KEY_ID?: string; R2_SECRET_ACCESS_KEY?: string; ANALYTICS_API_TOKEN?: string };

export const isBucketId = (value: unknown): value is BucketId => value === "public" || value === "private";
export const bucketOf = (env: AppEnv, id: BucketId): R2Bucket => (id === "public" ? env.MEDIA : env.PRIVATE);
export const bucketNameOf = (env: AppEnv, id: BucketId): string =>
  id === "public" ? env.MEDIA_BUCKET_NAME : env.PRIVATE_BUCKET_NAME;
