import { dashboardUrl, featureKey, type Feature } from "@demo/shared";
import { StrictMode, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { getConfig, type Config } from "./api.ts";
import { useLoad, useRoute } from "./hooks.ts";
import { ImagesPanel } from "./panels/ImagesPanel.tsx";
import { MediaTransformationsPanel } from "./panels/MediaTransformationsPanel.tsx";
import { R2Panel } from "./panels/R2Panel.tsx";
import { StreamPanel } from "./panels/StreamPanel.tsx";
import { LoadError } from "./states.tsx";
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
  if (config.state === "error") {
    return (
      <div className="pad">
        <LoadError code={config.code} />
      </div>
    );
  }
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
          <span className="tag">{isLocal ? t.envLocal : window.location.hostname}</span>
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
            <NavList features={features.filter((f) => f.category === category.id && f.status === "ready")} current={current} labelledBy={`group-${category.id}`} />
            <PlannedList features={features.filter((f) => f.category === category.id && f.status !== "ready")} current={current} />
          </section>
        ))}
        </nav>
      </aside>
      <main id="main" tabIndex={-1}>
        {current ? (
          <FeatureView key={featureKey(current)} feature={current} config={config.data} />
        ) : route === "/" ? (
          <Home config={config.data} />
        ) : (
          <>
            <h1>{t.notFound}</h1>
            <a className="link" href="#/">
              {t.home}
            </a>
          </>
        )}
      </main>
    </div>
  );
}

const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

function NavList({ features, current, labelledBy }: { features: Feature[]; current?: Feature; labelledBy?: string }) {
  if (features.length === 0) return null;
  return (
    <ul aria-labelledby={labelledBy}>
      {features.map((f) => (
        <li key={f.id}>
          <a href={`#/${featureKey(f)}`} aria-current={f === current ? "page" : undefined}>
            {f.product}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** 준비 중인 feature는 접어서 동작하는 feature가 먼저 보이게 한다. */
function PlannedList({ features, current }: { features: Feature[]; current?: Feature }) {
  if (features.length === 0) return null;
  return (
    <details open={current !== undefined && features.includes(current)}>
      <summary>{t.plannedCount(features.length)}</summary>
      <NavList features={features} current={current} />
    </details>
  );
}

function Home({ config }: { config: Config }) {
  const ready = config.features.filter((f) => f.status === "ready");
  return (
    <>
      <header>
        <h1>{t.title}</h1>
        <p>{t.homeIntro}</p>
      </header>
      <ul className="home">
        {ready.map((f) => (
          <li key={featureKey(f)}>
            <a href={`#/${featureKey(f)}`}>
              <span className="muted">{config.categories.find((c) => c.id === f.category)?.name}</span>
              <strong>{f.product}</strong>
              <span>{f.summary}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="note">{t.homePlanned(config.features.length - ready.length)}</p>
    </>
  );
}

function FeatureView({ feature, config }: { feature: Feature; config: Config }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const Panel = panels[featureKey(feature)];
  const path = t.paths[featureKey(feature)];
  const updated = useMemo(() => new Date(), [refreshKey]);
  return (
    <>
      <header>
        <p className="muted">{config.categories.find((c) => c.id === feature.category)?.name}</p>
        <h1>
          {feature.product}
          {feature.implementation === "mock" && <span className="tag">{t.mock}</span>}
          {feature.status === "planned" && <span className="tag">{t.planned}</span>}
        </h1>
        <p>{feature.summary}</p>
        <div className="actions">
          {Panel && (
            <>
              <button type="button" onClick={() => setRefreshKey((k) => k + 1)}>
                {t.refresh}
              </button>
              <span className="muted">{t.updated(updated)}</span>
              <a href={`${config.shopOrigin}/#/solutions`} target="_blank" rel="noreferrer">
                {t.openShop} ↗
              </a>
            </>
          )}
          {feature.dashboardPath && (
            <a href={dashboardUrl(feature.dashboardPath)} target="_blank" rel="noreferrer">
              {t.openDashboard} ↗
            </a>
          )}
        </div>
      </header>
      {path && (
        <ol className="path" aria-label={t.pathTitle}>
          {path.map(([name, does, acts]) => (
            <li key={name} className={acts ? "acts" : undefined}>
              <strong>{name}</strong>
              <span>{does}</span>
            </li>
          ))}
        </ol>
      )}
      <section className="panel">{Panel ? <Panel config={config} refreshKey={refreshKey} /> : <p className="muted">{t.plannedBody}</p>}</section>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
