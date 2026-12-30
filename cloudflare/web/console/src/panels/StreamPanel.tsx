import { dashboardUrl } from "@demo/shared";
import { formatBytes, getStreamAnalytics, getVideos, type Config, type VideoSummary } from "../api.ts";
import { useLoad, useStored } from "../hooks.ts";
import { Empty, LoadError } from "../states.tsx";
import { t } from "../strings.ts";

/** developer-platform/stream */
export function StreamPanel({ config, refreshKey }: { config: Config; refreshKey: number }) {
  const videos = useLoad(getVideos, [refreshKey], true);
  const [id, setId] = useStored<string | undefined>("stream.id", undefined);
  return (
    <>
      {videos.state === "loading" && <p className="muted" role="status">{t.loading}</p>}
      {videos.state === "error" && <LoadError code={videos.code} message={t.streamUnavailable} />}
      {videos.state === "ready" && videos.data.length === 0 && <Empty text={t.streamEmpty} config={config} />}
      {videos.state === "ready" && videos.data.length > 0 && <Videos videos={videos.data} id={id} setId={setId} />}
      {videos.state === "ready" && <Analytics refreshKey={refreshKey} names={new Map(videos.data.map((v) => [v.id, v.name ?? v.id]))} />}
      <Versus />
    </>
  );
}

function Videos({ videos, id, setId }: { videos: VideoSummary[]; id: string | undefined; setId: (id: string) => void }) {
  const selected = videos.find((v) => v.id === id) ?? videos[0]!;
  const playable = selected.ready && selected.iframeUrl !== undefined;
  // 로컬에서는 Stream이 인코딩하지 않으므로 길이와 화질을 알 수 없다.
  const unknown = selected.iframeUrl || selected.tokenFailed ? t.streamUnknown : t.streamLocalUnknown;

  return (
    <div className="stream">
      <ul className="video-list">
        {videos.map((v) => (
          <li key={v.id}>
            <button type="button" aria-pressed={v.id === selected.id} onClick={() => setId(v.id)}>
              <span>
                {v.name ?? v.id}
                {v.signed && <span className="tag private">{t.streamSigned}</span>}
              </span>
              <span className={`state ${v.ready ? "ok" : ""}`}>{stateLabel(v)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div>
        <div className={playable ? "player" : "player empty"}>
          {playable ? (
            <iframe
              key={selected.id}
              src={selected.iframeUrl}
              title={selected.name ?? selected.id}
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
              allowFullScreen
            />
          ) : (
            <p className="notice">{selected.iframeUrl ? stateLabel(selected) : selected.tokenFailed ? t.streamTokenFailed : t.streamNoPlayer}</p>
          )}
        </div>
        <dl className="stats">
          <div>
            <dt>{t.streamState}</dt>
            <dd>{stateLabel(selected)}</dd>
          </div>
          <div>
            <dt>{t.streamAccess}</dt>
            <dd>{selected.signed ? t.streamAccessSigned : t.streamAccessPublic}</dd>
          </div>
          <div>
            <dt>{t.streamDuration}</dt>
            <dd>{selected.duration > 0 ? t.seconds(Math.round(selected.duration)) : unknown}</dd>
          </div>
          <div>
            <dt>{t.streamInput}</dt>
            <dd>{selected.input.width > 0 ? `${selected.input.width}×${selected.input.height}` : unknown}</dd>
          </div>
          <div>
            <dt>{t.r2Size}</dt>
            <dd>{formatBytes(selected.sizeBytes)}</dd>
          </div>
          <div>
            <dt>{t.streamRenditions}</dt>
            <dd>{selected.renditions.length > 0 ? selected.renditions.join(" · ") : unknown}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

/** 국가별 뷰어와 인기 콘텐츠 (GraphQL Analytics API) */
function Analytics({ refreshKey, names }: { refreshKey: number; names: Map<string, string> }) {
  const analytics = useLoad(getStreamAnalytics, [refreshKey]);
  if (analytics.state === "loading") return <p className="note section" role="status">{t.streamAnalyticsLoading}</p>;
  const data = analytics.state === "ready" ? analytics.data : undefined;
  if (!data?.available) {
    return (
      <p className="note section" role={data ? undefined : "alert"}>
        {data?.reason === "not_configured" ? t.streamAnalyticsOff : t.streamAnalyticsFailed}{" "}
        <a className="link" href={dashboardUrl("/:account/stream/analytics")} target="_blank" rel="noreferrer">
          {t.streamAnalyticsLink} ↗
        </a>
      </p>
    );
  }
  return (
    <section className="section">
      <h2>{t.streamAnalyticsTitle(data.days)}</h2>
      {data.byCountry.length === 0 ? (
        <p className="muted">{t.streamAnalyticsEmpty}</p>
      ) : (
        <div className="compare">
          <Bars title={t.streamByCountry} rows={data.byCountry.map((r) => ({ label: r.country, minutes: r.minutes }))} />
          <Bars title={t.streamByVideo} rows={data.byVideo.map((r) => ({ label: names.get(r.id) ?? r.id, minutes: r.minutes }))} />
        </div>
      )}
    </section>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; minutes: number }[] }) {
  const max = Math.max(...rows.map((r) => r.minutes), 0.001);
  return (
    <div>
      <h3>{title}</h3>
      <ul className="bars">
        {rows.map((r, i) => (
          // 이름이 같은 영상이 있을 수 있어 순번을 key로 쓴다.
          <li key={i}>
            <span className="bar-label">{r.label}</span>
            <span className="bar-track">
              <span className="bar" style={{ width: `${(r.minutes / max) * 100}%` }} />
            </span>
            <span className="num">{t.streamMinutes(r.minutes)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Stream과 R2의 역할 구분 */
function Versus() {
  return (
    <section className="section">
      <h2>{t.vsTitle}</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">{t.vsAspect}</th>
            <th scope="col">Stream</th>
            <th scope="col">R2</th>
          </tr>
        </thead>
        <tbody>
          {t.vsRows.map(([aspect, stream, r2]) => (
            <tr key={aspect}>
              <th scope="row">{aspect}</th>
              <td>{stream}</td>
              <td>{r2}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function stateLabel(v: VideoSummary): string {
  const state = t.streamStates[v.state] ?? v.state;
  return v.pctComplete && !v.ready ? `${state} ${Math.round(Number(v.pctComplete))}%` : state;
}
