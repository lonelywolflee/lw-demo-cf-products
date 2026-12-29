import { listProducts } from "../api.ts";
import { SolutionCard } from "../components/Cards.tsx";
import { LoadError } from "../components/Layout.tsx";
import { useLoad } from "../hooks.ts";
import { t } from "../strings.ts";

export function Solutions() {
  const solutions = useLoad(listProducts, []);
  // 미리보기 안내는 영상이 있는 솔루션이 있고, 마우스가 있으며, 움직임을 멈추지 않았을 때만 보여준다.
  const canPreview =
    solutions.state === "ready" &&
    solutions.data.some((p) => p.hasVideo) &&
    window.matchMedia("(hover: hover)").matches &&
    document.documentElement.dataset.motion !== "off";
  return (
    <section className="page wrap">
      <div className="page-head">
        <h1>{t.solutionsPageTitle}</h1>
        <p className="lead">
          {t.solutionsPageLead}
          {canPreview && ` ${t.solutionsHoverHint}`}
        </p>
        <p className="muted">{t.solutionsWorks}</p>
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
      {solutions.state === "ready" && (
        <ul className="grid cols-4">
          {solutions.data.map((p) => (
            <li key={p.id}>
              <SolutionCard product={p} heading="h2" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
