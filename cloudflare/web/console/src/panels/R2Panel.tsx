import { Fragment, useEffect, useState } from "react";
import { formatBytes, getBucket, presign, setStorageClass, type BucketObject, type Config, type Presigned } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { Empty, LoadError } from "../states.tsx";
import { t } from "../strings.ts";

const classLabel = (storageClass: string) => (storageClass === "InfrequentAccess" ? "Infrequent Access" : storageClass);

/** developer-platform/r2 */
export function R2Panel({ config, refreshKey }: { config: Config; refreshKey: number }) {
  const [changed, setChanged] = useState(0);
  const [busy, setBusy] = useState<{ id: string; action: "presign" | "move" }>();
  const [failed, setFailed] = useState(false);
  const [link, setLink] = useState<{ id: string } & Presigned>();
  const [expired, setExpired] = useState(false);
  const [moved, setMoved] = useState<{ id: string; to: string }>();
  const bucket = useLoad(getBucket, [refreshKey, changed], true);
  useEffect(() => {
    if (!link) return;
    setExpired(false);
    const timer = setTimeout(() => setExpired(true), Math.max(0, Date.parse(link.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [link]);
  if (bucket.state === "loading") return <p className="muted" role="status">{t.loading}</p>;
  if (bucket.state === "error") return <LoadError code={bucket.code} />;
  const { objectCount, totalBytes, presignAvailable, objects } = bucket.data;
  const id = (o: BucketObject) => `${o.bucket}/${o.key}`;

  async function run(o: BucketObject, action: "presign" | "move", work: () => Promise<void>) {
    setBusy({ id: id(o), action });
    setFailed(false);
    try {
      await work();
    } catch {
      setFailed(true);
    }
    setBusy(undefined);
  }
  const issue = (o: BucketObject) => run(o, "presign", async () => setLink({ id: id(o), ...(await presign(o)) }));
  const move = (o: BucketObject) =>
    run(o, "move", async () => {
      const to = o.storageClass === "InfrequentAccess" ? "Standard" : "InfrequentAccess";
      await setStorageClass(o, to);
      setMoved({ id: id(o), to });
      setChanged((n) => n + 1);
    });
  const working = (o: BucketObject, action: "presign" | "move") => busy?.id === id(o) && busy.action === action;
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
      </dl>
      <p className="note">{t.r2BucketsNote}</p>
      <p className="note">{t.r2LifecycleNote}</p>
      {!presignAvailable && <p className="note warn">{t.r2PresignOff}</p>}
      {unchanged && <p className="note warn" role="status">{t.r2ClassUnchanged}</p>}
      {failed && <p className="error" role="alert">{t.r2ActionFailed}</p>}
      {objects.length === 0 ? (
        <Empty text={t.r2Empty} config={config} />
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
              <Fragment key={id(o)}>
                <tr className={moved?.id === id(o) && !unchanged ? "changed" : undefined}>
                  <td>
                    <span className={`tag ${o.bucket}`}>{o.bucket === "public" ? t.r2Public : t.r2Private}</span>
                  </td>
                  <td>
                    {o.name && <strong className="object-name">{o.name}</strong>}
                    <span className="mono">{o.key}</span>
                  </td>
                  <td>{o.contentType ?? "-"}</td>
                  <td className="num">{formatBytes(o.size)}</td>
                  <td>
                    <span className="tag class">{classLabel(o.storageClass)}</span>
                  </td>
                  <td>{new Date(o.uploaded).toLocaleString("ko-KR")}</td>
                  <td className="row-actions">
                    <button type="button" disabled={!presignAvailable || busy !== undefined} onClick={() => issue(o)}>
                      {working(o, "presign") ? t.r2Working : t.r2Presign}
                    </button>
                    <button type="button" disabled={busy !== undefined} onClick={() => move(o)}>
                      {working(o, "move") ? t.r2Working : o.storageClass === "InfrequentAccess" ? t.r2ToStandard : t.r2ToIa}
                    </button>
                  </td>
                </tr>
                {link?.id === id(o) && (
                  <tr className="link-row">
                    <td colSpan={7}>
                      <div className="url">
                        <span>{t.r2PresignTitle}</span>
                        <code>{link.url}</code>
                      </div>
                      <p className="note">
                        {expired ? t.r2PresignExpired : t.r2PresignExpires(new Date(link.expiresAt))}{" "}
                        {!expired && (
                          <a className="link" href={link.url} target="_blank" rel="noreferrer">
                            {t.r2Open} ↗
                          </a>
                        )}
                      </p>
                      <button type="button" onClick={() => setLink(undefined)}>
                        {t.close}
                      </button>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </>
  );
}
