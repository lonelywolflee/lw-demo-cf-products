import { imageUrl, type ImageFit, type ImageFormat } from "@demo/shared";
import { getPublicObjects, mediaSource, objectLabel, type Config } from "../api.ts";
import { useLoad, useStored } from "../hooks.ts";
import { Empty, LoadError } from "../states.tsx";
import { t } from "../strings.ts";
import { Compare } from "./Compare.tsx";

const formats: ImageFormat[] = ["auto", "avif", "webp", "jpeg"];
const fits: ImageFit[] = ["scale-down", "contain", "cover", "crop", "pad"];
/** format=auto는 Accept 헤더로 포맷을 고르므로, 측정할 때 브라우저와 같은 값을 보낸다. */
const BROWSER_ACCEPT = "image/avif,image/webp,image/*,*/*;q=0.8";

/** developer-platform/images */
export function ImagesPanel({ config, refreshKey }: { config: Config; refreshKey: number }) {
  const bucket = useLoad(getPublicObjects, [refreshKey], true);
  const [key, setKey] = useStored<string | undefined>("images.key", undefined);
  const [width, setWidth] = useStored("images.width", 600);
  const [quality, setQuality] = useStored("images.quality", 80);
  const [format, setFormat] = useStored<ImageFormat>("images.format", "auto");
  const [fit, setFit] = useStored<ImageFit>("images.fit", "scale-down");
  const [watermark, setWatermark] = useStored("images.watermark", false);

  if (bucket.state === "loading") return <p className="muted" role="status">{t.loading}</p>;
  if (bucket.state === "error") return <LoadError code={bucket.code} />;
  const images = bucket.data.filter((o) => o.contentType?.startsWith("image/"));
  if (images.length === 0) return <Empty text={t.noImages} config={config} />;

  const selected = images.find((o) => o.key === key) ?? images[0]!;
  const sourceUrl = mediaSource(config, selected.key);
  const resultUrl = imageUrl(config.shopOrigin, config.mediaBaseUrl ? sourceUrl : `/media/${selected.key}`, {
    width,
    quality,
    format,
    fit,
    watermark: watermark ? t.imgWatermarkText : undefined,
  });

  return (
    <>
      <div className="controls">
        <label>
          {t.imgSource}
          <select value={selected.key} onChange={(e) => setKey(e.target.value)}>
            {images.map((o) => (
              <option key={o.key} value={o.key}>
                {objectLabel(o)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.imgWidth} <output>{width}px</output>
          <input type="range" min={100} max={2000} step={50} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
        </label>
        <label>
          {t.imgQuality} <output>{quality}</output>
          <input type="range" min={10} max={100} step={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
        </label>
        <label>
          {t.imgFormat}
          <select value={format} onChange={(e) => setFormat(e.target.value as ImageFormat)}>
            {formats.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          {t.imgFit}
          <select value={fit} onChange={(e) => setFit(e.target.value as ImageFit)}>
            {fits.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={watermark} onChange={(e) => setWatermark(e.target.checked)} />
          {t.imgWatermark}
        </label>
      </div>
      <Compare
        sourceUrl={sourceUrl}
        resultUrl={resultUrl}
        accept={BROWSER_ACCEPT}
        source={<img src={sourceUrl} alt={t.source} />}
        result={(ok) => (ok ? <img src={resultUrl} alt={t.result} /> : null)}
      />
    </>
  );
}
