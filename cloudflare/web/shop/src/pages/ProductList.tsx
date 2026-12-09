import type { Product } from "@demo/shared";
import { useState } from "react";
import { listProducts } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { previewSources, TransformedImage } from "../media.tsx";
import { t } from "../strings.ts";

export function ProductList() {
  const products = useLoad(listProducts, []);
  return (
    <section>
      <h1>{t.listTitle}</h1>
      {products.state === "loading" && <p className="muted">{t.loading}</p>}
      {products.state === "error" && <p className="error">{t.loadFailed}</p>}
      {products.state === "ready" && products.data.length === 0 && <p className="muted">{t.listEmpty}</p>}
      {products.state === "ready" && (
        <ul className="grid">
          {products.data.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ProductCard({ product }: { product: Product }) {
  const [hover, setHover] = useState(false);
  const [clipFailed, setClipFailed] = useState(false);
  const preview = product.videoUrl && !clipFailed ? previewSources(product.videoUrl, 480) : undefined;
  return (
    <a
      className="card"
      href={`#/p/${product.id}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <div className="thumb">
        <TransformedImage
          src={product.imageUrl}
          alt={product.name}
          widths={[320, 480, 640, 960]}
          sizes="(max-width: 640px) 50vw, 300px"
        />
        {preview && hover && (
          <video src={preview.clip} poster={preview.poster} autoPlay muted loop playsInline onError={() => setClipFailed(true)} />
        )}
        {product.hasVideo && <span className="badge">{t.hasVideo}</span>}
      </div>
      <div className="card-body">
        <span className="card-name">{product.name}</span>
        <span className="price">{t.won(product.price)}</span>
      </div>
    </a>
  );
}
