import { categories as consoleCategories } from "@demo/shared";
import { categories, categoryName, findProduct, packagesWith, products, type CategoryId } from "../catalog.ts";
import { PackageCard, ProductCard } from "../components/Cards.tsx";
import { Flow } from "../components/Flow.tsx";
import { productUseCases } from "../diagrams.ts";
import { productDetails } from "../product-details.ts";
import { NotFound } from "../components/Layout.tsx";
import { t } from "../strings.ts";

/** console과 Cloudflare 자료에서 쓰는 카테고리 이름. 화면을 오갈 때 같은 분류임을 알 수 있게 함께 적는다. */
const consoleNames = new Map<string, string>(consoleCategories.map((c) => [c.id, c.name]));

export function Products({ category }: { category: string | null }) {
  const active = categories.find((c) => c.id === category)?.id;
  const shown = categories.filter((c) => !active || c.id === active);
  const chip = (id: CategoryId | undefined, label: string) => (
    <a className="chip" href={id ? `#/products?c=${id}` : "#/products"} aria-current={active === id ? "true" : undefined}>
      {label}
    </a>
  );
  return (
    <section className="page wrap">
      <div className="page-head">
        <h1>{t.productsPageTitle}</h1>
        <p className="lead">{t.productsPageLead}</p>
      </div>
      <nav className="chips" aria-label={t.footCategories}>
        {chip(undefined, t.filterAll)}
        {categories.map((c) => (
          <span key={c.id}>{chip(c.id, c.name)}</span>
        ))}
      </nav>
      {shown.map((c) => (
        <section className="block" key={c.id}>
          <div className="block-head">
            <h2>
              {c.name} <span className="meta">{consoleNames.get(c.id)}</span>
            </h2>
            <p>{c.summary}</p>
          </div>
          <ul className="grid cols-3">
            {products
              .filter((p) => p.category === c.id)
              .map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

export function ProductDetail({ id }: { id: string }) {
  const product = findProduct(id);
  if (!product) return <NotFound />;
  const inPackages = packagesWith(product.id);
  const useCase = productUseCases[product.id];
  const details = productDetails[product.id];
  return (
    <article className="page wrap">
      <a className="back" href={`#/products?c=${product.category}`}>
        {categoryName(product.category)}
      </a>
      <div className="detail-grid">
        <div className="page-head">
          <h1>{product.name}</h1>
          <p className="lead">{product.summary}</p>
          <div className="actions">
            {product.usedHere && (
              <a className="button primary" href="#/architecture">
                {t.archSee}
              </a>
            )}
            <a className={product.usedHere ? "button" : "button primary"} href={product.docs} target="_blank" rel="noopener noreferrer">
              {t.openDocs}
            </a>
          </div>
        </div>
        <div className="points">
          <h2>{t.pointsTitle}</h2>
          <ol className="outcomes">
            {product.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          {product.usedHere && (
            <p className="used-here">
              <span className="live">{t.liveHere}</span>
              <span>
                {t.usedHereTitle}: {product.usedHere}
              </span>
            </p>
          )}
        </div>
      </div>

      {details && (
        <section className="block">
          <h2>{t.factsTitle}</h2>
          <dl className="facts">
            <div>
              <dt>{t.formTitle}</dt>
              <dd>{details.form}</dd>
            </div>
            <div>
              <dt>{t.whenTitle}</dt>
              <dd>
                <ul>
                  {details.when.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt>{t.billingTitle}</dt>
              <dd>{details.billing}</dd>
            </div>
          </dl>
          <p className="flow-note">{t.billingNote}</p>
        </section>
      )}

      {useCase && (
        <section className="block">
          <h2>{t.useCaseTitle}</h2>
          <div className="frame">
            <div className="frame-body">
              <p className="frame-title">{useCase.title}</p>
              <Flow rows={useCase.rows} />
              <p className="flow-note">{t.diagramNote}</p>
            </div>
          </div>
        </section>
      )}

      <section className="block">
        <h2>{t.inPackages}</h2>
        {inPackages.length === 0 ? (
          <p className="muted">{t.inNoPackage}</p>
        ) : (
          <ul className="grid cols-2">
            {inPackages.map((p) => (
              <li key={p.id}>
                <PackageCard pkg={p} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
