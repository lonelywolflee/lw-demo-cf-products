import { productsOf, type CatalogPackage } from "../catalog.ts";
import { t } from "../strings.ts";

/**
 * 패키지의 흐름도: 들어오는 것 → Cloudflare 네트워크 → 제품 갈래.
 * 선 위의 점은 장식이므로 보조 기술에는 목록으로만 읽힌다.
 */
export function Flow({ pkg, size = "lg", marks = false }: { pkg: CatalogPackage; size?: "lg" | "sm"; marks?: boolean }) {
  return (
    <div className={`flow flow-${size}`}>
      <div className="flow-node flow-in">{pkg.input}</div>
      <span className="flow-wire" aria-hidden="true">
        <i />
      </span>
      <div className="flow-node flow-hub">{size === "lg" ? t.hub : "Cloudflare"}</div>
      <span className="flow-wire" aria-hidden="true">
        <i />
      </span>
      <ul className="flow-lanes">
        {productsOf(pkg).map((p, i) => (
          <li key={p.id} style={{ "--i": i } as React.CSSProperties}>
            <span className="flow-stub" aria-hidden="true">
              <i />
            </span>
            <span className="flow-node flow-lane">
              {p.name}
              {marks && p.usedHere && <em className="live">{t.liveHere}</em>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
