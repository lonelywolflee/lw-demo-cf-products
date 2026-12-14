/**
 * Images와 Media Transformations의 변환 URL을 만든다.
 * 옵션 이름과 범위는 공식 문서 기준이다.
 *   https://developers.cloudflare.com/images/optimization/features
 *   https://developers.cloudflare.com/stream/transform-videos/
 */

export type ImageFit = "scale-down" | "contain" | "cover" | "crop" | "pad";
export type ImageFormat = "auto" | "avif" | "webp" | "jpeg";

export type ImageOptions = {
  width?: number;
  height?: number;
  fit?: ImageFit;
  quality?: number;
  format?: ImageFormat;
  /** 오른쪽 아래에 그릴 워터마크 문구 */
  watermark?: string;
};

export type MediaOptions =
  | { mode: "frame"; time?: number; width?: number; height?: number; fit?: MediaFit; format?: "jpg" | "png" }
  | { mode: "video"; time?: number; duration?: number; width?: number; height?: number; fit?: MediaFit; audio?: boolean };

export type MediaFit = "contain" | "scale-down" | "cover";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

export function imageOptionString(o: ImageOptions): string {
  const parts: string[] = [];
  if (o.width) parts.push(`width=${clamp(o.width, 1, 12000)}`);
  if (o.height) parts.push(`height=${clamp(o.height, 1, 12000)}`);
  if (o.fit) parts.push(`fit=${o.fit}`);
  if (o.quality) parts.push(`quality=${clamp(o.quality, 1, 100)}`);
  parts.push(`format=${o.format ?? "auto"}`);
  if (o.watermark) {
    const text = encodeURIComponent(o.watermark.replace(/[(),=]/g, ""));
    parts.push(`draw=((text=${text},size=32,color=white,opacity=0.7,bottom=16,right=16))`);
  }
  return parts.join(",");
}

export function mediaOptionString(o: MediaOptions): string {
  const parts = [`mode=${o.mode}`];
  if (o.time !== undefined) parts.push(`time=${clamp(o.time, 0, 600)}s`);
  if (o.mode === "video" && o.duration !== undefined) parts.push(`duration=${clamp(o.duration, 1, 60)}s`);
  if (o.width) parts.push(`width=${clamp(o.width, 10, 2000)}`);
  if (o.height) parts.push(`height=${clamp(o.height, 10, 2000)}`);
  // fit=cover는 width와 height가 모두 있어야 한다. 하나만 있으면 요청 전체가 400(9401)으로 거부된다.
  if (o.fit && (o.fit !== "cover" || (o.width && o.height))) parts.push(`fit=${o.fit}`);
  if (o.mode === "video" && o.audio === false) parts.push("audio=false");
  if (o.mode === "frame" && o.format) parts.push(`format=${o.format}`);
  return parts.join(",");
}

/**
 * @param zoneOrigin 변환을 켠 zone의 origin. 같은 origin이면 빈 문자열.
 * @param source 같은 zone의 경로("/media/a.jpg") 또는 절대 URL.
 */
export function imageUrl(zoneOrigin: string, source: string, options: ImageOptions): string {
  const src = source.startsWith("/") ? source.slice(1) : source;
  return `${zoneOrigin}/cdn-cgi/image/${imageOptionString(options)}/${src}`;
}

/** Media Transformations의 source는 절대 URL이어야 한다. */
export function mediaUrl(zoneOrigin: string, absoluteSource: string, options: MediaOptions): string {
  if (!/^https?:\/\//.test(absoluteSource)) {
    throw new Error(`Media Transformations source must be an absolute URL: ${absoluteSource}`);
  }
  return `${zoneOrigin}/cdn-cgi/media/${mediaOptionString(options)}/${absoluteSource}`;
}

export function toAbsolute(urlOrPath: string, origin: string): string {
  return new URL(urlOrPath, origin).toString();
}
