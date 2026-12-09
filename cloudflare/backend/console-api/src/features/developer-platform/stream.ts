/** developer-platform/stream: 영상의 인코딩 상태, 제공 화질, 접근 제어, 시청 지표를 console 패널에 내보낸다. */
import type { AppEnv } from "../../env.ts";

export type VideoSummary = {
  id: string;
  name?: string;
  state: string;
  pctComplete?: string;
  ready: boolean;
  /** 서명 토큰이 있어야 재생되는 영상인지 */
  signed: boolean;
  duration: number;
  sizeBytes: number;
  input: { width: number; height: number };
  created: string;
  iframeUrl?: string;
  renditions: string[];
};

export async function listVideos(stream: StreamBinding): Promise<VideoSummary[]> {
  const videos = await stream.videos.list({ limit: 20 });
  return Promise.all(videos.map((video) => summarize(stream, video)));
}

async function summarize(stream: StreamBinding, video: StreamVideo): Promise<VideoSummary> {
  const host = streamHost(video.hlsPlaybackUrl);
  const signed = video.requireSignedURLs === true;
  // 서명 재생 영상은 영상 ID 자리에 토큰을 넣어야 열린다. console은 관리 화면이므로 국가 제한 없이 발급한다.
  const playbackId = host && signed ? await stream.video(video.id).generateToken().catch(() => undefined) : video.id;
  return {
    id: video.id,
    name: video.meta?.name,
    state: video.status.state,
    pctComplete: video.status.pctComplete,
    ready: video.readyToStream,
    signed,
    duration: video.duration,
    sizeBytes: video.size,
    input: video.input,
    created: video.created,
    iframeUrl: host && playbackId ? `https://${host}/${playbackId}/iframe` : undefined,
    renditions:
      host && playbackId && video.readyToStream ? await renditions(`https://${host}/${playbackId}/manifest/video.m3u8`) : [],
  };
}

/** HLS 매니페스트의 RESOLUTION 값에서 제공 화질 목록을 읽는다. */
async function renditions(hlsUrl: string): Promise<string[]> {
  try {
    const response = await fetch(hlsUrl);
    return response.ok ? parseRenditions(await response.text()) : [];
  } catch {
    return [];
  }
}

export function parseRenditions(manifest: string): string[] {
  const heights = new Set<number>();
  for (const match of manifest.matchAll(/RESOLUTION=\d+x(\d+)/g)) heights.add(Number(match[1]));
  return [...heights].sort((a, b) => a - b).map((h) => `${h}p`);
}

/** 로컬 시뮬레이션은 customer-placeholder 호스트를 돌려주므로 실제 재생 주소로 보지 않는다. */
function streamHost(url: string): string | undefined {
  try {
    const host = new URL(url).host;
    return host.endsWith(".cloudflarestream.com") && !host.startsWith("customer-placeholder.") ? host : undefined;
  } catch {
    return undefined;
  }
}

export type StreamAnalytics =
  | { available: false; reason: "not_configured" | "query_failed" }
  | { available: true; days: number; byCountry: { country: string; minutes: number }[]; byVideo: { id: string; minutes: number }[] };

const ANALYTICS_DAYS = 7;
const ANALYTICS_QUERY = `
query StreamMinutes($accountTag: string!, $start: Date, $end: Date) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      streamMinutesViewedAdaptiveGroups(
        filter: { date_geq: $start, date_lt: $end }
        orderBy: [sum_minutesViewed_DESC]
        limit: 1000
      ) {
        sum { minutesViewed }
        dimensions { uid clientCountryName }
      }
    }
  }
}`;

type AnalyticsRow = { sum: { minutesViewed: number }; dimensions: { uid: string; clientCountryName: string } };

/** GraphQL Analytics API에서 최근 7일의 시청 시간을 국가별, 영상별로 가져온다. */
export async function streamAnalytics(env: AppEnv): Promise<StreamAnalytics> {
  if (!env.ACCOUNT_ID || !env.ANALYTICS_API_TOKEN) return { available: false, reason: "not_configured" };
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  try {
    const response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${env.ANALYTICS_API_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({
        query: ANALYTICS_QUERY,
        variables: { accountTag: env.ACCOUNT_ID, start: day(-ANALYTICS_DAYS + 1), end: day(1) },
      }),
    });
    const body = await response.json<{
      data?: { viewer: { accounts: { streamMinutesViewedAdaptiveGroups: AnalyticsRow[] }[] } };
      errors?: unknown[] | null;
    }>();
    const rows = body.data?.viewer.accounts[0]?.streamMinutesViewedAdaptiveGroups;
    if (!response.ok || !rows || (body.errors && body.errors.length > 0)) {
      console.warn("Stream analytics failed", response.status, JSON.stringify(body.errors));
      return { available: false, reason: "query_failed" };
    }
    return { available: true, days: ANALYTICS_DAYS, ...aggregate(rows) };
  } catch (error) {
    console.warn("Stream analytics failed", error);
    return { available: false, reason: "query_failed" };
  }
}

export function aggregate(rows: AnalyticsRow[]) {
  const total = (pick: (row: AnalyticsRow) => string) => {
    const sums = new Map<string, number>();
    for (const row of rows) sums.set(pick(row), (sums.get(pick(row)) ?? 0) + row.sum.minutesViewed);
    return [...sums].sort((a, b) => b[1] - a[1]).slice(0, 10);
  };
  return {
    byCountry: total((r) => r.dimensions.clientCountryName).map(([country, minutes]) => ({ country, minutes })),
    byVideo: total((r) => r.dimensions.uid).map(([id, minutes]) => ({ id, minutes })),
  };
}
