import { dashboardUrl, featureKey, type Feature } from "@demo/shared";
import { StrictMode, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { getConfig, type Config } from "./api.ts";
import { useLoad, useRoute } from "./hooks.ts";
import { ImagesPanel } from "./panels/ImagesPanel.tsx";
import { MediaTransformationsPanel } from "./panels/MediaTransformationsPanel.tsx";
import { R2Panel } from "./panels/R2Panel.tsx";
import { StreamPanel } from "./panels/StreamPanel.tsx";
import { t } from "./strings.ts";
import "./styles.css";

/** feature 식별자(<category>/<feature>)와 패널을 잇는다. 패널이 없는 feature는 "준비 중"으로 보인다. */
const panels: Partial<Record<string, (props: { config: Config; refreshKey: number }) => ReactNode>> = {
  "developer-platform/r2": R2Panel,
  "developer-platform/images": ImagesPanel,
  "developer-platform/stream": StreamPanel,
  "developer-platform/media-transformations": MediaTransformationsPanel,
};

function App() {
  const config = useLoad(getConfig, []);
  const route = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = config.state === "ready" ? config.data.features.find((f) => `/${featureKey(f)}` === route) : undefined;
  // 화면이 바뀐 것을 제목과 포커스로 알리고, 좁은 화면에서 열어둔 메뉴를 닫는다.
  const first = useRef(true);
  useEffect(() => {
    document.title = current ? `${current.product} · ${t.title}` : t.title;
    setMenuOpen(false);
    if (!first.current) document.getElementById("main")?.focus();
    first.current = false;
  }, [route, current]);
  if (config.state === "loading") return <p className="muted pad" role="status">{t.loading}</p>;
  if (config.state === "error") return <p className="error pad" role="alert">{t.loadFailed}</p>;
  const { categories, features } = config.data;

  return (
    <div className="layout">
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}>
        {t.skip}
      </a>
      <aside>
        <div className="aside-head">
          <a className="title" href="#/">
            {t.title}
          </a>
          <button type="button" className="menu-button" aria-expanded={menuOpen} aria-controls="feature-nav" onClick={() => setMenuOpen(!menuOpen)}>
            {t.menu}
          </button>
        </div>
        <nav id="feature-nav" className={menuOpen ? "open" : undefined} aria-label={t.navLabel}>
        {categories.map((category) => (
          <section key={category.id}>
            <p className="group" id={`group-${category.id}`}>
              {category.name}
            </p>
            <ul aria-labelledby={`group-${category.id}`}>
              {features
                .filter((f) => f.category === category.id)
                .map((f) => (
                  <li key={f.id}>
                    <a
                      href={`#/${featureKey(f)}`}
                      aria-current={f === current ? "page" : undefined}
                      className={f.status === "ready" ? "" : "dim"}
                    >
                      {f.product}
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        </nav>
      </aside>
      <main id="main" tabIndex={-1}>{current ? <FeatureView key={featureKey(current)} feature={current} config={config.data} /> : <p className="muted">{t.pickFeature}</p>}</main>
    </div>
  );
}

function FeatureView({ feature, config }: { feature: Feature; config: Config }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const Panel = panels[featureKey(feature)];
  return (
    <>
      <header>
        <p className="mono muted">{featureKey(feature)}</p>
        <h1>
          {feature.product}
          {feature.implementation === "mock" && <span className="tag">{t.mock}</span>}
          {feature.status === "planned" && <span className="tag">{t.planned}</span>}
        </h1>
        <p>{feature.summary}</p>
        <div className="actions">
          {Panel && (
            <button type="button" onClick={() => setRefreshKey((k) => k + 1)}>
              {t.refresh}
            </button>
          )}
          <a href={config.shopOrigin} target="_blank" rel="noreferrer">
            {t.openShop} ↗
          </a>
          {feature.dashboardPath && (
            <a href={dashboardUrl(feature.dashboardPath)} target="_blank" rel="noreferrer">
              {t.openDashboard} ↗
            </a>
          )}
        </div>
      </header>
      <section className="panel">{Panel ? <Panel config={config} refreshKey={refreshKey} /> : <p className="muted">{t.plannedBody}</p>}</section>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
