import { listProducts } from "../api.ts";
import { SolutionCard } from "../components/Cards.tsx";
import { useLoad } from "../hooks.ts";
import { t } from "../strings.ts";

export function Solutions() {
  const solutions = useLoad(listProducts, []);
  return (
    <section className="page wrap">
      <div className="page-head">
        <h1>{t.solutionsPageTitle}</h1>
        <p className="lead">{t.solutionsPageLead}</p>
        <p className="muted">{t.solutionsWorks}</p>
      </div>
      {solutions.state === "loading" && <p className="muted" role="status">{t.loading}</p>}
      {solutions.state === "error" && <p className="error" role="alert">{t.loadFailed}</p>}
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
