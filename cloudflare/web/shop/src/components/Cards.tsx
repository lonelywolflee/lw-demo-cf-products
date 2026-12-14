import type { Product } from "@demo/shared";
import { useState } from "react";
import { categoryName, type CatalogPackage, type CatalogProduct } from "../catalog.ts";
import { packageFlows } from "../diagrams.ts";
import { previewSources, TransformedImage } from "../media.tsx";
import { t } from "../strings.ts";
import { Flow } from "./Flow.tsx";

export function PackageCard({ pkg }: { pkg: CatalogPackage }) {
  return (
    <a className="card package-card" href={`#/packages/${pkg.id}`}>
      <div className="card-visual">
        <Flow rows={packageFlows[pkg.id] ?? []} size="sm" />
      </div>
      <div className="card-text">
        <h3>{pkg.name}</h3>
        <p>{pkg.summary}</p>
        <span className="meta">{t.productCount(pkg.products.length)}</span>
      </div>
    </a>
  );
}

export function ProductCard({ product, showCategory = false }: { product: CatalogProduct; showCategory?: boolean }) {
  return (
    <a className="card product-card" href={`#/products/${product.id}`}>
      <div className="card-text">
        {showCategory && <span className="meta">{categoryName(product.category)}</span>}
        <h3>{product.name}</h3>
        <p>{product.summary}</p>
        {product.usedHere && <span className="live">{t.liveHere}</span>}
      </div>
    </a>
  );
}

/** 파트너 솔루션 카드. 이미지는 Images로 변환하고, 마우스를 올리면 Media Transformations 미리보기 클립을 재생한다. */
export function SolutionCard({ product }: { product: Product }) {
  const [hover, setHover] = useState(false);
  const [clipFailed, setClipFailed] = useState(false);
  const preview = product.videoUrl && !clipFailed ? previewSources(product.videoUrl, 480) : undefined;
  return (
    <a
      className="card solution-card"
      href={`#/solutions/${product.id}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <div className="thumb">
        <TransformedImage
          src={product.imageUrl}
          alt=""
          widths={[320, 480, 640, 960]}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 300px"
        />
        {preview && hover && (
          <video src={preview.clip} poster={preview.poster} autoPlay muted loop playsInline onError={() => setClipFailed(true)} />
        )}
        {product.hasVideo && <span className="badge">{t.hasVideo}</span>}
      </div>
      <div className="card-text">
        <h3>{product.name}</h3>
        {product.description && <p className="clamp">{product.description}</p>}
        <span className="meta">{t.virtualPrice(product.price)}</span>
      </div>
    </a>
  );
}
