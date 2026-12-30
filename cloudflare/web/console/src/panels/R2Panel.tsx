import { useState } from "react";
import { formatBytes, getBucket, presign, setStorageClass, type BucketObject, type Presigned } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { t } from "../strings.ts";

/** developer-platform/r2 */
export function R2Panel({ refreshKey }: { refreshKey: number }) {
  const [changed, setChanged] = useState(0);
  const [busy, setBusy] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [link, setLink] = useState<{ key: string } & Presigned>();
  const [moved, setMoved] = useState<{ id: string; to: string }>();
  const bucket = useLoad(getBucket, [refreshKey, changed]);
  if (bucket.state === "loading" && changed === 0) return <p className="muted" role="status">{t.loading}</p>;
  if (bucket.state === "error") return <p className="error" role="alert">{t.loadFailed}</p>;
  if (bucket.state !== "ready") return <p className="muted">{t.r2Working}</p>;
  const { objectCount, totalBytes, presignAvailable, objects } = bucket.data;
  const id = (o: BucketObject) => `${o.bucket}/${o.key}`;

  async function run(o: BucketObject, action: () => Promise<void>) {
    setBusy(id(o));
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    }
    setBusy(undefined);
  }
  const issue = (o: BucketObject) => run(o, async () => setLink({ key: o.key, ...(await presign(o)) }));
  const move = (o: BucketObject) =>
    run(o, async () => {
      const to = o.storageClass === "InfrequentAccess" ? "Standard" : "InfrequentAccess";
      await setStorageClass(o, to);
      setMoved({ id: id(o), to });
      setChanged((n) => n + 1);
    });
  // 로컬 R2는 storage class를 바꿔도 Standard로 반환한다.
  const unchanged = moved && objects.some((o) => id(o) === moved.id && o.storageClass !== moved.to);

  return (
    <>
      <dl className="stats">
        <div>
          <dt>{t.r2Objects}</dt>
          <dd>{objectCount}</dd>
        </div>
        <div>
          <dt>{t.r2Bytes}</dt>
          <dd>{formatBytes(totalBytes)}</dd>
        </div>
        <div>
          <dt>{t.r2Egress}</dt>
          <dd>{t.r2EgressValue}</dd>
        </div>
      </dl>
      <p className="note">{t.r2BucketsNote}</p>
      <p className="note">{t.r2LifecycleNote}</p>
      {!presignAvailable && <p className="note">{t.r2PresignOff}</p>}
      {unchanged && <p className="note warn" role="status">{t.r2ClassUnchanged}</p>}
      {failed && <p className="error" role="alert">{t.r2ActionFailed}</p>}
      {link && (
        <div className="url">
          <label>
            {t.r2PresignTitle(link.key)}
            <input readOnly value={link.url} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <p className="note">
            {t.r2PresignExpires(new Date(link.expiresAt))}{" "}
            <a className="link" href={link.url} target="_blank" rel="noreferrer">
              {t.r2Open} ↗
            </a>
          </p>
        </div>
      )}
      {objects.length === 0 ? (
        <p className="muted">{t.r2Empty}</p>
      ) : (
        <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{t.r2Bucket}</th>
              <th scope="col">{t.r2Key}</th>
              <th scope="col">{t.r2Type}</th>
              <th scope="col" className="num">{t.r2Size}</th>
              <th scope="col">{t.r2Class}</th>
              <th scope="col">{t.r2Uploaded}</th>
              <th scope="col">{t.r2Actions}</th>
            </tr>
          </thead>
          <tbody>
            {objects.map((o) => (
              <tr key={id(o)} className={moved?.id === id(o) && !unchanged ? "changed" : undefined}>
                <td>
                  <span className={`tag ${o.bucket}`}>{o.bucket === "public" ? t.r2Public : t.r2Private}</span>
                </td>
                <td className="mono">{o.key}</td>
                <td>{o.contentType ?? "-"}</td>
                <td className="num">{formatBytes(o.size)}</td>
                <td>
                  <span className="tag class">{o.storageClass}</span>
                </td>
                <td>{new Date(o.uploaded).toLocaleString("ko-KR")}</td>
                <td className="row-actions">
                  <button type="button" disabled={!presignAvailable || busy !== undefined} onClick={() => issue(o)}>
                    {t.r2Presign}
                  </button>
                  <button type="button" disabled={busy !== undefined} onClick={() => move(o)}>
                    {busy === id(o) ? t.r2Working : o.storageClass === "InfrequentAccess" ? t.r2ToStandard : t.r2ToIa}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </>
  );
}
