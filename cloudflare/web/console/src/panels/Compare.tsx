import { useEffect, useState, type ReactNode } from "react";
import { formatBytes, probe, type ProbeResult } from "../api.ts";
import { t } from "../strings.ts";

type Measured = { state: "measuring" } | { state: "failed" } | { state: "done"; result: ProbeResult };

function useProbe(url: string, accept?: string): Measured {
  const [value, setValue] = useState<Measured>({ state: "measuring" });
  useEffect(() => {
    let cancelled = false;
    setValue({ state: "measuring" });
    // 슬라이더를 움직이는 동안 요청이 몰리지 않게 잠시 기다린다.
    const timer = setTimeout(() => {
      probe(url, accept).then(
        (result) => !cancelled && setValue({ state: "done", result }),
        () => !cancelled && setValue({ state: "failed" }),
      );
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [url, accept]);
  return value;
}

/** 원본과 변환 결과를 나란히 놓고 용량과 포맷을 비교한다. */
export function Compare(props: {
  sourceUrl: string;
  resultUrl: string;
  accept?: string;
  source: ReactNode;
  result: (ok: boolean) => ReactNode;
}) {
  const source = useProbe(props.sourceUrl);
  const result = useProbe(props.resultUrl, props.accept);
  const ok = result.state === "done" && result.result.status === 200;
  const saved =
    ok && source.state === "done" && source.result.bytes > 0
      ? Math.round((1 - result.result.bytes / source.result.bytes) * 100)
      : undefined;

  return (
    <>
      <div className="compare">
        <figure>
          <figcaption>
            <strong>{t.source}</strong>
            <Meta measured={source} />
          </figcaption>
          <div className="stage">{props.source}</div>
        </figure>
        <figure>
          <figcaption>
            <strong>{t.result}</strong>
            <Meta measured={result} />
          </figcaption>
          <div className="stage">
            {result.state === "done" && !ok ? <p className="notice">{t.unavailable}</p> : props.result(ok)}
          </div>
        </figure>
      </div>
      {saved !== undefined && <p className={saved > 0 ? "saving" : "muted"}>{saved > 0 ? t.saved(saved) : t.larger}</p>}
      <label className="url">
        {t.url}
        <input readOnly value={props.resultUrl} onFocus={(e) => e.currentTarget.select()} />
      </label>
    </>
  );
}

function Meta({ measured }: { measured: Measured }) {
  if (measured.state === "measuring") return <span className="muted">{t.measuring}</span>;
  if (measured.state === "failed") return <span className="muted">-</span>;
  const { status, bytes, contentType } = measured.result;
  if (status !== 200) return <span className="muted">HTTP {status}</span>;
  return (
    <span className="meta">
      {formatBytes(bytes)} · {contentType ?? "-"}
    </span>
  );
}
