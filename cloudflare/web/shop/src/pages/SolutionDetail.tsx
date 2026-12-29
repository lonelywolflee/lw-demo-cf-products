import type { Product } from "@demo/shared";
import { useEffect, useState } from "react";
import { getProduct } from "../api.ts";
import { findProduct } from "../catalog.ts";
import { LoadError } from "../components/Layout.tsx";
import { useLoad } from "../hooks.ts";
import { TransformedImage } from "../media.tsx";
import { t } from "../strings.ts";

const ENCODING_POLL_MS = 5000;

export function SolutionDetail({ id }: { id: string }) {
  const product = useLoad(() => getProduct(id), [id]);
  if (product.state === "loading") return <p className="page wrap muted" role="status">{t.loading}</p>;
  if (product.state === "error") {
    return (
      <div className="page wrap">
        <a className="back" href="#/solutions">
          {t.back}
        </a>
        {product.code === "not_found" ? <p className="error" role="alert">{t.notFound}</p> : <LoadError />}
      </div>
    );
  }
  const p = product.data;
  return (
    <article className="page wrap">
      <a className="back" href="#/solutions">
        {t.back}
      </a>
      <div className="detail-grid">
        <div className="detail-image">
          <TransformedImage
            src={p.imageUrl}
            alt={p.name}
            widths={[640, 960, 1280, 1920]}
            sizes="(max-width: 900px) 100vw, 560px"
            options={{ fit: "scale-down" }}
            eager
          />
        </div>
        <div className="page-head">
          <h1>{p.name}</h1>
          <p className="lead">{t.virtualPrice(p.price)}</p>
          {p.description && <p className="solution-description">{p.description}</p>}
          <p className="muted">{t.demoNotice}</p>
        </div>
      </div>
      {p.hasVideo && <ProductVideo product={p} />}
      <section className="block">
        <h2>{t.solutionWorksTitle}</h2>
        <ul className="works">
          {["r2", "images", ...(p.hasVideo ? ["stream"] : [])].map((id) => {
            const used = findProduct(id);
            return (
              used && (
                <li key={id}>
                  <a className="link" href={`#/products/${id}`}>
                    {used.name}
                  </a>
                  <span>{used.usedHere}</span>
                </li>
              )
            );
          })}
        </ul>
        <a className="button" href="#/architecture">
          {t.archSee}
        </a>
      </section>
    </article>
  );
}

/**
 * developer-platform/stream: 인코딩이 끝나면 Stream 플레이어로 재생한다.
 * 서명 재생 영상은 API가 발급한 토큰이 들어간 주소로만 열리고, 허용 국가가 아니면 토큰을 받지 못한다.
 * 인코딩이 끝나지 않았으면 끝날 때까지 몇 초마다 상태를 다시 조회한다.
 */
function ProductVideo({ product }: { product: Product }) {
  const [stream, setStream] = useState(product.stream);
  const waiting = stream !== undefined && !stream.ready && !stream.blocked;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      getProduct(product.id).then((p) => setStream(p.stream), () => undefined);
    }, ENCODING_POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, product.id]);
  const playable = stream?.ready && stream.iframeUrl;
  return (
    <section className="block video">
      <h2>{t.videoTitle}</h2>
      {stream?.signed && (
        <p className="policy">
          <span className="live">{t.signedBadge}</span>
          {stream.allowedCountries.length > 0 ? t.allowedCountries(stream.allowedCountries) : t.allCountries}
          {stream.viewerCountry && ` · ${t.viewerCountry(stream.viewerCountry)}`}
          {stream.tokenExpiresAt && ` · ${t.tokenExpires(new Date(stream.tokenExpiresAt))}`}
        </p>
      )}
      {stream?.blocked ? (
        <p className="error">{t.videoBlocked}</p>
      ) : playable ? (
        <div className="player">
          <iframe
            src={stream.iframeUrl}
            title={t.videoTitle}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
            allowFullScreen
          />
        </div>
      ) : product.videoUrl ? (
        <>
          <p className="muted">{stream?.iframeUrl ? t.videoEncoding : t.videoOriginal}</p>
          <div className="player">
            <video src={product.videoUrl} controls playsInline />
          </div>
        </>
      ) : (
        <p className="muted">{stream?.iframeUrl ? t.videoEncoding : t.videoSignedUnavailable}</p>
      )}
    </section>
  );
}
