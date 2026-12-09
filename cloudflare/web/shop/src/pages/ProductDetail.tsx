import type { Product } from "@demo/shared";
import { getProduct } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { TransformedImage } from "../media.tsx";
import { t } from "../strings.ts";

export function ProductDetail({ id }: { id: string }) {
  const product = useLoad(() => getProduct(id), [id]);
  if (product.state === "loading") return <p className="muted">{t.loading}</p>;
  if (product.state === "error") {
    return <p className="error">{product.code === "not_found" ? t.notFound : t.loadFailed}</p>;
  }
  const p = product.data;
  return (
    <article className="detail">
      <a className="back" href="#/">
        ← {t.back}
      </a>
      <div className="detail-main">
        <div className="detail-image">
          <TransformedImage
            src={p.imageUrl}
            alt={p.name}
            widths={[640, 960, 1280, 1920]}
            sizes="(max-width: 900px) 100vw, 560px"
            options={{ fit: "scale-down" }}
          />
        </div>
        <div>
          <h1>{p.name}</h1>
          <p className="price large">{t.won(p.price)}</p>
        </div>
      </div>
      {p.hasVideo && <ProductVideo product={p} />}
    </article>
  );
}

/**
 * developer-platform/stream: 인코딩이 끝나면 Stream 플레이어로 재생한다.
 * 서명 재생 영상은 API가 발급한 토큰이 들어간 주소로만 열리고, 허용 국가가 아니면 토큰을 받지 못한다.
 */
function ProductVideo({ product }: { product: Product }) {
  const stream = product.stream;
  const playable = stream?.ready && stream.iframeUrl;
  return (
    <section className="video">
      <h2>{t.videoTitle}</h2>
      {stream?.signed && (
        <p className="policy">
          <span className="badge inline">{t.signedBadge}</span>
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
