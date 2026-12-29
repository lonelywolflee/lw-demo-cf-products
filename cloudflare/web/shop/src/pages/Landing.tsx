import { categories, findPackage, packages, products } from "../catalog.ts";
import { listProducts } from "../api.ts";
import { PackageCard, ProductCard, SolutionCard } from "../components/Cards.tsx";
import { Flow } from "../components/Flow.tsx";
import { LoadError } from "../components/Layout.tsx";
import { packageFlows } from "../diagrams.ts";
import { useLoad } from "../hooks.ts";
import { t } from "../strings.ts";

const featured = findPackage("media-delivery")!;
const live = products.filter((p) => p.usedHere);
const liveIds = new Set(live.map((p) => p.id));
const liveCount = (pkg: (typeof packages)[number]) => pkg.products.filter((id) => liveIds.has(id)).length;
/** 랜딩에는 이 사이트에 적용된 제품이 많은 패키지 몇 개만 보여주고, 전체는 패키지 화면으로 안내한다. */
const shownPackages = [...packages].sort((a, b) => liveCount(b) - liveCount(a)).slice(0, 4);

export function Landing() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy enter">
            <p className="eyebrow">{t.heroFact(products.length, packages.length, categories.length)}</p>
            <h1>{t.heroTitle}</h1>
            <p className="lead">{t.heroLead}</p>
            <div className="actions">
              <a className="button primary" href="#/packages">
                {t.seePackages}
              </a>
              <a className="button" href="#/products">
                {t.seeProducts}
              </a>
            </div>
            <p className="hero-notice">{t.demoNotice}</p>
          </div>
          <a className="frame enter enter-late" href={`#/packages/${featured.id}`} aria-label={featured.name}>
            <div className="frame-bar">
              <span className="frame-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="frame-path">{t.framePath(featured.id)}</span>
            </div>
            <div className="frame-body">
              <p className="frame-title">{featured.name}</p>
              <p className="frame-sub">{featured.summary}</p>
              <Flow rows={packageFlows[featured.id] ?? []} size="md" />
              <p className="flow-note">{t.diagramNote}</p>
            </div>
          </a>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>{t.packagesTitle}</h2>
            <p>{t.packagesLead}</p>
          </div>
          <ul className="grid cols-2">
            {shownPackages.map((p) => (
              <li key={p.id}>
                <PackageCard pkg={p} />
              </li>
            ))}
          </ul>
          <a className="link section-more" href="#/packages">
            {t.allPackages(packages.length)}
          </a>
        </div>
      </section>

      <section className="section tinted">
        <div className="wrap">
          <div className="section-head">
            <h2>{t.productsTitle}</h2>
            <p>{t.productsLead}</p>
          </div>
          <ul className="category-list">
            {categories.map((c) => {
              const list = products.filter((p) => p.category === c.id);
              return (
                <li key={c.id}>
                  <a className="category-row" href={`#/products?c=${c.id}`}>
                    <span className="category-name">{c.name}</span>
                    <span className="category-summary">{c.summary}</span>
                    <span className="category-products">{list.map((p) => p.name).join(" · ")}</span>
                    <span className="meta">{t.productCount(list.length)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="section-more">
            <a className="link" href="#/products">
              {t.allProducts(products.length)}
            </a>
          </p>
        </div>
      </section>

      <section className="section dark">
        <div className="wrap built">
          <div className="section-head">
            <h2>{t.builtTitle}</h2>
            <p>{t.builtLead}</p>
            <a className="button on-dark" href="#/architecture">
              {t.archSee}
            </a>
          </div>
          <ul className="built-list">
            {live.map((p) => (
              <li key={p.id}>
                <a href={`#/products/${p.id}`}>
                  <span className="built-name">{p.name}</span>
                  <span className="built-where">{p.usedHere}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <LatestSolutions />

      <section className="section close">
        <div className="wrap">
          <h2>{t.closeTitle}</h2>
          <div className="actions">
            <a className="button primary" href="#/packages">
              {t.seePackages}
            </a>
            <a className="button" href="#/products">
              {t.seeProducts}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function LatestSolutions() {
  const solutions = useLoad(listProducts, []);
  return (
    <section className="section">
      <div className="wrap">
        <div className="section-head">
          <h2>{t.solutionsTitle}</h2>
          <p>{t.solutionsLead}</p>
        </div>
        {solutions.state === "loading" && <p className="muted" role="status">{t.loading}</p>}
        {solutions.state === "error" && <LoadError />}
        {solutions.state === "ready" && solutions.data.length === 0 && (
          <div className="empty">
            <p>{t.solutionsEmpty}</p>
            <a className="button" href="#/sell">
              {t.navSell}
            </a>
          </div>
        )}
        {solutions.state === "ready" && solutions.data.length > 0 && (
          <>
            <ul className="grid cols-4">
              {solutions.data.slice(0, 4).map((p) => (
                <li key={p.id}>
                  <SolutionCard product={p} />
                </li>
              ))}
            </ul>
            <p className="section-more">
              <a className="link" href="#/solutions">
                {t.allSolutions}
              </a>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
