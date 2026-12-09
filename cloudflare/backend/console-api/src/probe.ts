/**
 * 변환 전후의 용량과 포맷을 비교하기 위해 URL을 대신 요청해 준다.
 * 브라우저는 다른 origin의 응답 크기를 읽을 수 없어서 필요하다.
 * 허용된 origin(shop, 미디어 도메인)만 요청한다.
 */

export type ProbeResult = { status: number; contentType: string | null; bytes: number };

const MAX_PROBE_BYTES = 120 * 1024 * 1024;

export function isAllowed(target: URL, allowedOrigins: string[]): boolean {
  return allowedOrigins.some((origin) => origin !== "" && new URL(origin).origin === target.origin);
}

export async function probe(target: URL, accept: string | undefined): Promise<ProbeResult> {
  // 변환을 쓸 수 없는 환경에서는 원본으로 리다이렉트되므로, 따라가지 않고 그 상태를 그대로 알린다.
  const response = await fetch(target, { headers: accept ? { accept } : {}, redirect: "manual" });
  let bytes = 0;
  if (response.body) {
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_PROBE_BYTES) {
        await reader.cancel();
        break;
      }
    }
  }
  return { status: response.status, contentType: response.headers.get("content-type"), bytes };
}
