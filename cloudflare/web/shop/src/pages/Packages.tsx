import { findPackage, packages, productsOf } from "../catalog.ts";
import { PackageCard, ProductCard } from "../components/Cards.tsx";
import { Flow } from "../components/Flow.tsx";
import { packageFlows } from "../diagrams.ts";
import { NotFound } from "../components/Layout.tsx";
import { t } from "../strings.ts";

export function Packages() {
  return (
    <section className="page wrap">
      <div className="page-head">
        <h1>{t.packagesPageTitle}</h1>
        <p className="lead">{t.packagesPageLead}</p>
      </div>
      <ul className="grid cols-2">
        {packages.map((p) => (
          <li key={p.id}>
            <PackageCard pkg={p} heading="h2" />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PackageDetail({ id }: { id: string }) {
  const pkg = findPackage(id);
  if (!pkg) return <NotFound />;
  /** 이 패키지와 겹치는 제품 수. 관련이 많은 패키지를 먼저 보여준다. */
  const shared = (other: (typeof packages)[number]) => other.products.filter((id) => pkg.products.includes(id)).length;
  return (
    <article className="page wrap">
      <a className="back" href="#/packages">
        {t.packagesPageTitle}
      </a>
      <div className="detail-stack">
        <div className="page-head">
          <h1>{pkg.name}</h1>
          <p className="lead">{pkg.summary}</p>
          <dl className="fit">
            <dt>{t.fitLabel}</dt>
            <dd>{pkg.fit}</dd>
          </dl>
        </div>
        <div className="frame">
          <div className="frame-bar">
            <span className="frame-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="frame-path">{t.framePath(pkg.id)}</span>
          </div>
          <div className="frame-body">
            <Flow rows={packageFlows[pkg.id] ?? []} marks />
            <p className="flow-note">{t.diagramNote}</p>
          </div>
        </div>
      </div>

      <section className="block">
        <h2>{t.outcomesTitle}</h2>
        <ol className="outcomes">
          {pkg.outcomes.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      </section>

      <section className="block">
        <h2>{t.includedTitle}</h2>
        <ul className="grid cols-3">
          {productsOf(pkg).map((p) => (
            <li key={p.id}>
              <ProductCard product={p} showCategory />
            </li>
          ))}
        </ul>
      </section>

      <section className="block">
        <h2>{t.otherPackages}</h2>
        <ul className="grid cols-2">
          {packages
            .filter((p) => p.id !== pkg.id)
            .sort((a, b) => shared(b) - shared(a))
            .slice(0, 2)
            .map((p) => (
              <li key={p.id}>
                <PackageCard pkg={p} />
              </li>
            ))}
        </ul>
      </section>
    </article>
  );
}
