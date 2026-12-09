/**
 * developer-platform/r2: R2의 S3 호환 API용 Presigned URL을 만든다.
 * Worker 전용이다 (web에서는 가져오지 않는다).
 *   https://developers.cloudflare.com/r2/api/s3/presigned-urls/
 */
import { AwsClient } from "aws4fetch";

export type R2Credentials = { accountId: string; accessKeyId: string; secretAccessKey: string };

/** ACCOUNT_ID는 wrangler vars, 나머지 둘은 secret이다. 하나라도 없으면 Presigned URL을 쓰지 않는다. */
export type R2CredentialEnv = { ACCOUNT_ID?: string; R2_ACCESS_KEY_ID?: string; R2_SECRET_ACCESS_KEY?: string };

export function r2Credentials(env: R2CredentialEnv): R2Credentials | undefined {
  if (!env.ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) return undefined;
  return { accountId: env.ACCOUNT_ID, accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY };
}

export function objectUrl(accountId: string, bucket: string, key: string): URL {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return new URL(`https://${accountId}.r2.cloudflarestorage.com/${bucket}/${path}`);
}

export async function presignUrl(
  credentials: R2Credentials,
  bucket: string,
  method: "GET" | "PUT",
  key: string,
  expiresSeconds: number,
): Promise<string> {
  const url = objectUrl(credentials.accountId, bucket, key);
  url.searchParams.set("X-Amz-Expires", String(expiresSeconds));
  const client = new AwsClient({
    accessKeyId: credentials.accessKeyId,
    secretAccessKey: credentials.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const signed = await client.sign(new Request(url, { method }), { aws: { signQuery: true } });
  return signed.url;
}
