/** developer-platform/r2: 상품 미디어 원본을 R2에 저장하고 제공한다. */

export const MEDIA_PREFIX = "/media/";

export async function putMedia(bucket: R2Bucket, key: string, file: File): Promise<void> {
  await bucket.put(key, file.stream(), {
    httpMetadata: { contentType: file.type || "application/octet-stream" },
  });
}

/** 객체를 다른 버킷으로 옮긴다. 공개 영상을 서명 재생으로 바꾸거나 그 반대일 때 쓴다. 없으면 false. */
export async function moveObject(from: R2Bucket, to: R2Bucket, key: string): Promise<boolean> {
  const object = await from.get(key);
  if (!object) return false;
  await to.put(key, object.body, { httpMetadata: object.httpMetadata });
  await from.delete(key);
  return true;
}

/** MEDIA_BASE_URL이 있으면 R2 사용자 지정 도메인의 URL을, 없으면 이 Worker의 경로를 돌려준다. */
export function mediaUrlFor(mediaBaseUrl: string, key: string): string {
  return mediaBaseUrl ? `${mediaBaseUrl.replace(/\/$/, "")}/${key}` : `${MEDIA_PREFIX}${key}`;
}

/**
 * R2 객체를 내려준다. Media Transformations는 origin이 HEAD와 range 요청을 지원하고
 * Content-Range를 돌려줄 것을 요구하므로 둘 다 처리한다.
 */
export async function serveMedia(bucket: R2Bucket, request: Request, key: string): Promise<Response> {
  if (request.method === "HEAD") {
    const head = await bucket.head(key);
    if (!head) return new Response(null, { status: 404 });
    return new Response(null, { headers: baseHeaders(head, head.size) });
  }

  const head = await bucket.head(key);
  if (!head) return new Response("Not found", { status: 404 });
  const range = parseRange(request.headers.get("range"), head.size);
  const object = await bucket.get(key, { range, onlyIf: request.headers });
  if (!object) return new Response("Not found", { status: 404 });
  if (!("body" in object)) return new Response(null, { status: 304, headers: baseHeaders(object, 0) });
  if (!range) return new Response(object.body, { headers: baseHeaders(object, object.size) });

  const headers = baseHeaders(object, range.length);
  headers.set("content-range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
  return new Response(object.body, { status: 206, headers });
}

function baseHeaders(object: R2Object, length: number): Headers {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=3600");
  headers.set("content-length", String(length));
  return headers;
}

/** "bytes=a-b", "bytes=a-", "bytes=-n" 형태의 단일 범위만 처리한다. 그 밖에는 전체를 돌려준다. */
export function parseRange(header: string | null, size: number): { offset: number; length: number } | undefined {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || size === 0) return undefined;
  const [, start, end] = match;
  if (start === "" && end === "") return undefined;
  if (start === "") {
    const length = Math.min(Number(end), size);
    return length > 0 ? { offset: size - length, length } : undefined;
  }
  const offset = Number(start);
  if (offset >= size) return undefined;
  const last = end === "" ? size - 1 : Math.min(Number(end), size - 1);
  return last >= offset ? { offset, length: last - offset + 1 } : undefined;
}
