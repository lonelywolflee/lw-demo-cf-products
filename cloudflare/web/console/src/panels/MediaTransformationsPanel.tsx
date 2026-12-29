import { mediaUrl } from "@demo/shared";
import { useState } from "react";
import { getPublicObjects, mediaSource, type Config } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { t } from "../strings.ts";
import { Compare } from "./Compare.tsx";

/** developer-platform/media-transformations */
export function MediaTransformationsPanel({ config, refreshKey }: { config: Config; refreshKey: number }) {
  const bucket = useLoad(getPublicObjects, [refreshKey]);
  const [key, setKey] = useState<string>();
  const [mode, setMode] = useState<"frame" | "video">("frame");
  const [time, setTime] = useState(1);
  const [duration, setDuration] = useState(4);
  const [width, setWidth] = useState(480);

  if (bucket.state === "loading") return <p className="muted" role="status">{t.loading}</p>;
  if (bucket.state === "error") return <p className="error" role="alert">{t.loadFailed}</p>;
  const videos = bucket.data.filter((o) => o.contentType?.startsWith("video/"));
  if (videos.length === 0) return <p className="muted">{t.noVideos}</p>;

  const selected = videos.find((o) => o.key === key) ?? videos[0]!;
  const sourceUrl = mediaSource(config, selected.key);
  const resultUrl = mediaUrl(
    config.shopOrigin,
    sourceUrl,
    mode === "frame" ? { mode, time, width } : { mode, time, duration, width, audio: false },
  );

  return (
    <>
      <div className="controls">
        <label>
          {t.mtSource}
          <select value={selected.key} onChange={(e) => setKey(e.target.value)}>
            {videos.map((o) => (
              <option key={o.key}>{o.key}</option>
            ))}
          </select>
        </label>
        <label>
          {t.mtMode}
          <select value={mode} onChange={(e) => setMode(e.target.value as "frame" | "video")}>
            <option value="frame">{t.mtFrame}</option>
            <option value="video">{t.mtVideo}</option>
          </select>
        </label>
        <label>
          {t.mtTime} <output>{t.seconds(time)}</output>
          <input type="range" min={0} max={60} value={time} onChange={(e) => setTime(Number(e.target.value))} />
        </label>
        {mode === "video" && (
          <label>
            {t.mtDuration} <output>{t.seconds(duration)}</output>
            <input type="range" min={1} max={30} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
          </label>
        )}
        <label>
          {t.mtWidth} <output>{width}px</output>
          <input type="range" min={160} max={1280} step={40} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
        </label>
      </div>
      <Compare
        sourceUrl={sourceUrl}
        resultUrl={resultUrl}
        source={<video src={sourceUrl} controls muted playsInline />}
        result={(ok) =>
          !ok ? null : mode === "frame" ? (
            <img src={resultUrl} alt={t.result} />
          ) : (
            <video key={resultUrl} src={resultUrl} autoPlay muted loop playsInline controls />
          )
        }
      />
    </>
  );
}
