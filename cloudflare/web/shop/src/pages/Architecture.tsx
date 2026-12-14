import { findProduct } from "../catalog.ts";
import { Flow } from "../components/Flow.tsx";
import { actors, definitions, scenarios, tiers, zone } from "../site-architecture.ts";
import { t } from "../strings.ts";

const two = (n: number) => String(n).padStart(2, "0");

/** 이 사이트가 실제로 쓰는 Cloudflare 제품의 구성도와 요청 경로. 내용은 site-architecture.ts에 있다. */
export function Architecture() {
  return (
    <article className="page wrap arch">
      <div className="page-head">
        <p className="eyebrow">{t.archEyebrow}</p>
        <h1>{t.archTitle}</h1>
        <p className="lead">{t.archLead}</p>
      </div>

      <section className="arch-map" aria-label={t.archMapLabel}>
        <ul className="arch-actors">
          {actors.map((a) => (
            <li key={a.name}>
              <span className="arch-actor-name">{a.name}</span>
              <span className="arch-actor-does">{a.does}</span>
              <i className="arch-drop" aria-hidden="true" />
            </li>
          ))}
        </ul>
        <div className="arch-board">
          <p className="arch-zone">
            <span className="arch-zone-brand">{t.hub}</span>
            <span>
              {t.archZone} <code>{zone}</code>
            </span>
          </p>
          {tiers.map((tier, i) => (
            <section className="arch-tier" key={tier.name}>
              <div className="arch-tier-head">
                <span className="arch-num">{two(i + 1)}</span>
                <h2>{tier.name}</h2>
                <p>{tier.note}</p>
              </div>
              <ul className="arch-nodes">
                {tier.nodes.map((n) => (
                  <li key={`${n.productId}-${n.resource}`}>
                    <a href={`#/products/${n.productId}`}>
                      <span className="arch-node-name">{findProduct(n.productId)?.name ?? n.productId}</span>
                      <code>{n.resource}</code>
                      <span className="arch-node-role">{n.role}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="flow-note">{t.archMapNote}</p>
      </section>

      <section className="block">
        <div className="block-head">
          <h2>{t.archScenariosTitle}</h2>
          <p>{t.archScenariosLead}</p>
        </div>
        <ol className="scenarios">
          {scenarios.map((s, i) => (
            <li className="scenario" key={s.title}>
              <div className="scenario-head">
                <span className="arch-num">{two(i + 1)}</span>
                <h3>{s.title}</h3>
                <p>{s.lead}</p>
              </div>
              <div className="frame">
                <div className="frame-body">
                  <Flow rows={s.rows} />
                </div>
              </div>
              <ol className="scenario-steps">
                {s.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
        <p className="flow-note">{t.diagramNote}</p>
      </section>

      <section className="block">
        <div className="block-head">
          <h2>{t.archDefsTitle}</h2>
          <p>{t.archDefsLead}</p>
        </div>
        <dl className="arch-defs">
          {definitions.map((d) => (
            <div key={d.where}>
              <dt>{d.what}</dt>
              <dd>
                <code>{d.where}</code>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="block">
        <div className="actions">
          <a className="button primary" href="#/products">
            {t.seeProducts}
          </a>
          <a className="button" href="#/packages">
            {t.seePackages}
          </a>
        </div>
      </section>
    </article>
  );
}
