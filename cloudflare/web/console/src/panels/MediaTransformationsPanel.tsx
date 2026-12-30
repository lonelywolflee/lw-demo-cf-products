import { mediaUrl } from "@demo/shared";
import { useState } from "react";
import { getPublicObjects, mediaSource, objectLabel, type Config } from "../api.ts";
import { useLoad, useStored } from "../hooks.ts";
import { Empty, LoadError } from "../states.tsx";
import { t } from "../strings.ts";
import { Compare } from "./Compare.tsx";

/** developer-platform/media-transformations */
export function MediaTransformationsPanel({ config, refreshKey }: { config: Config; refreshKey: number }) {
  const bucket = useLoad(getPublicObjects, [refreshKey], true);
  const [key, setKey] = useStored<string | undefined>("mt.key", undefined);
  const [mode, setMode] = useStored<"frame" | "video">("mt.mode", "frame");
  const [storedTime, setTime] = useStored("mt.time", 1);
  const [storedDuration, setDuration] = useStored("mt.duration", 4);
  const [width, setWidth] = useStored("mt.width", 480);
  /** 원본 영상의 길이(초). 메타데이터를 읽은 뒤에 알 수 있다. */
  const [length, setLength] = useState<number>();

  if (bucket.state === "loading") return <p className="muted" role="status">{t.loading}</p>;
  if (bucket.state === "error") return <LoadError code={bucket.code} />;
  const videos = bucket.data.filter((o) => o.contentType?.startsWith("video/"));
  if (videos.length === 0) return <Empty text={t.noVideos} config={config} />;

  const selected = videos.find((o) => o.key === key) ?? videos[0]!;
  const sourceUrl = mediaSource(config, selected.key);
  // 영상 길이를 벗어난 값은 변환 오류가 되므로 슬라이더 범위를 길이에 맞춘다.
  const maxTime = length ? Math.max(0, Math.floor(length) - 1) : 60;
  const time = Math.min(storedTime, maxTime);
  const maxDuration = length ? Math.max(1, Math.min(30, Math.floor(length - time))) : 30;
  const duration = Math.min(storedDuration, maxDuration);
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
              <option key={o.key} value={o.key}>
                {objectLabel(o)}
              </option>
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
          <input type="range" min={0} max={maxTime} value={time} onChange={(e) => setTime(Number(e.target.value))} />
        </label>
        {mode === "video" && (
          <label>
            {t.mtDuration} <output>{t.seconds(duration)}</output>
            <input type="range" min={1} max={maxDuration} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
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
        saving={false}
        source={<video key={sourceUrl} src={sourceUrl} controls muted playsInline onLoadedMetadata={(e) => setLength(e.currentTarget.duration)} />}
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
