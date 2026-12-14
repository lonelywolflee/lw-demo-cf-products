/** developer-platform/stream: 원본 영상을 Stream에 등록하고, 재생 정책에 맞는 재생 정보를 돌려준다. */
import { isCountryBlocked, type StreamInfo } from "@demo/shared";

export type PlaybackPolicy = {
  /** 서명 토큰이 있어야만 재생되게 한다 */
  signed: boolean;
  /** 재생을 허용할 국가. 비어 있으면 모든 국가 */
  allowedCountries: string[];
};

/** 재생 토큰의 수명. 페이지를 열 때마다 새로 발급하므로 짧게 둔다. */
const TOKEN_TTL_SECONDS = 10 * 60;

/** Stream이 URL에서 영상을 가져가 인코딩한다. 실패해도 상품 등록은 계속되도록 undefined를 돌려준다. */
export async function registerVideo(
  stream: StreamBinding,
  sourceUrl: string,
  name: string,
  policy: PlaybackPolicy,
): Promise<string | undefined> {
  try {
    const video = await stream.upload(sourceUrl, { meta: { name }, requireSignedURLs: policy.signed });
    return video.id;
  } catch (error) {
    console.warn("Stream upload failed", error);
    return undefined;
  }
}

/** 이미 등록된 영상의 서명 재생 여부를 바꾼다. 실패하면 false. */
export async function setSigned(stream: StreamBinding, id: string, signed: boolean): Promise<boolean> {
  try {
    await stream.video(id).update({ requireSignedURLs: signed });
    return true;
  } catch (error) {
    console.warn("Stream update failed", id, error);
    return false;
  }
}

/** 인코딩이 끝났는지. 알 수 없으면 undefined. */
export async function isReady(stream: StreamBinding, id: string): Promise<boolean | undefined> {
  try {
    return (await stream.video(id).details()).readyToStream;
  } catch (error) {
    console.warn("Stream details failed", id, error);
    return undefined;
  }
}

/** 솔루션을 지울 때 Stream의 영상도 지운다. 실패하면 false를 돌려주고 삭제는 계속된다. */
export async function removeVideo(stream: StreamBinding, id: string): Promise<boolean> {
  try {
    await stream.video(id).delete();
    return true;
  } catch (error) {
    console.warn("Stream delete failed", id, error);
    return false;
  }
}

/**
 * 서명 재생 영상은 요청 국가를 확인한 뒤에만 토큰을 발급한다 (Workers 연계).
 * 같은 국가 규칙을 토큰에도 넣어, 토큰이 다른 나라로 전달되어도 Stream이 재생을 막는다.
 */
export async function streamInfo(
  stream: StreamBinding,
  id: string,
  policy: PlaybackPolicy,
  viewerCountry: string | undefined,
): Promise<StreamInfo | undefined> {
  let video: StreamVideo;
  try {
    video = await stream.video(id).details();
  } catch (error) {
    console.warn("Stream details failed", id, error);
    return undefined;
  }

  const base = {
    id: video.id,
    ready: video.readyToStream,
    state: video.status.state,
    signed: policy.signed,
    allowedCountries: policy.allowedCountries,
    viewerCountry,
  };
  const host = streamHost(video);

  if (!policy.signed) {
    return {
      ...base,
      blocked: false,
      iframeUrl: host && `https://${host}/${video.id}/iframe`,
      previewUrl: video.preview,
      thumbnailUrl: video.thumbnail,
    };
  }

  if (isCountryBlocked(policy.allowedCountries, viewerCountry)) return { ...base, blocked: true };

  const expiresAt = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  try {
    const token = await stream.video(id).generateToken({ expiresAt, accessRules: accessRules(policy.allowedCountries) });
    return {
      ...base,
      blocked: false,
      tokenExpiresAt: new Date(expiresAt * 1000).toISOString(),
      iframeUrl: host && `https://${host}/${token}/iframe`,
    };
  } catch (error) {
    console.warn("Stream token failed", id, error);
    return { ...base, blocked: false };
  }
}

export function accessRules(allowedCountries: string[]): StreamAccessRule[] | undefined {
  if (allowedCountries.length === 0) return undefined;
  return [
    { type: "ip.geoip.country", action: "allow", country: allowedCountries },
    { type: "any", action: "block" },
  ];
}

/**
 * 재생 URL의 호스트(customer-<code>.cloudflarestream.com).
 * 로컬 시뮬레이션은 customer-placeholder 호스트를 돌려주므로 실제 재생 주소로 보지 않는다.
 */
function streamHost(video: Pick<StreamVideo, "hlsPlaybackUrl">): string | undefined {
  try {
    const host = new URL(video.hlsPlaybackUrl).host;
    return host.endsWith(".cloudflarestream.com") && !host.startsWith("customer-placeholder.") ? host : undefined;
  } catch {
    return undefined;
  }
}
