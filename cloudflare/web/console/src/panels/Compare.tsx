import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatBytes, probe, type ProbeResult } from "../api.ts";
import { t } from "../strings.ts";

type Measured = { state: "measuring" } | { state: "failed" } | { state: "done"; result: ProbeResult };

function useProbe(url: string, accept?: string): [Measured, () => void] {
  const [value, setValue] = useState<Measured>({ state: "measuring" });
  const [attempt, setAttempt] = useState(0);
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
  }, [url, accept, attempt]);
  return [value, () => setAttempt((n) => n + 1)];
}

/** 원본과 변환 결과를 나란히 놓고 용량과 포맷을 비교한다. */
export function Compare(props: {
  sourceUrl: string;
  resultUrl: string;
  accept?: string;
  /** 원본과 용량을 비교하는 것이 의미 있을 때만 절감률을 보여준다. */
  saving?: boolean;
  source: ReactNode;
  result: (ok: boolean) => ReactNode;
}) {
  const [source] = useProbe(props.sourceUrl);
  const [measured, retry] = useProbe(props.resultUrl, props.accept);
  // 옵션을 바꿔 다시 측정하는 동안에는 직전 결과를 흐리게 남겨 둔다.
  const last = useRef<Measured>(undefined);
  if (measured.state !== "measuring") last.current = measured;
  const result = last.current ?? measured;
  // 로컬 개발 서버는 변환을 지원하지 않는다. 그 밖의 환경에서 200이 아니면 요청이 거부된 것이다.
  const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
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
            <Meta measured={measured} />
          </figcaption>
          <div className={measured.state === "measuring" ? "stage busy" : "stage"}>
            {result.state === "failed" ? (
              <div className="notice" role="alert">
                <p>{t.probeFailed}</p>
                <button type="button" onClick={retry}>
                  {t.retry}
                </button>
              </div>
            ) : result.state === "done" && !ok ? (
              <p className="notice">{local ? t.unavailable : t.rejected(result.result.status)}</p>
            ) : (
              props.result(ok)
            )}
          </div>
        </figure>
      </div>
      {props.saving !== false && saved !== undefined && ok && source.state === "done" && (
        <p className={saved > 0 ? "saving" : "muted"}>
          <strong>{saved > 0 ? t.saved(saved) : t.larger}</strong>{" "}
          <span className="meta">
            {formatBytes(source.result.bytes)} → {formatBytes(result.result.bytes)}
          </span>
        </p>
      )}
      <p className="url">
        <span>{t.url}</span>
        <code>{props.resultUrl}</code>
      </p>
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
