import { Fragment } from "react";
import { findProduct } from "../catalog.ts";
import type { FlowRow, FlowStep } from "../diagrams.ts";
import { t } from "../strings.ts";

/** 이어지는 Cloudflare 단계를 한 상자로 묶는다. */
function groupSteps(row: FlowRow): FlowStep[][] {
  const groups: FlowStep[][] = [];
  for (const step of row) {
    const last = groups.at(-1);
    if (step.cf && last?.[0]?.cf) last.push(step);
    else groups.push([step]);
  }
  return groups;
}

const Wire = () => (
  <span className="flow-wire" aria-hidden="true">
    <i />
  </span>
);

/**
 * 요청 경로 개념도. 줄마다 왼쪽에서 오른쪽으로 읽는다.
 * 작은 크기(카드)에서는 노드의 설명을 생략한다. 선 위의 점은 장식이다.
 */
export function Flow({ rows, size = "lg", marks = false }: { rows: FlowRow[]; size?: "lg" | "sm"; marks?: boolean }) {
  const step = (s: FlowStep, key: number) => (
    <ul className="flow-step" key={key}>
      {s.nodes.map((n) => (
        <li className="flow-node" key={n.label}>
          <span className="flow-name">{n.label}</span>
          {size === "lg" && n.does && <span className="flow-does">{n.does}</span>}
          {marks && n.productId && findProduct(n.productId)?.usedHere && <em className="live">{t.liveHere}</em>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`flow flow-${size}`}>
      {rows.map((row, r) => (
        <div className="flow-row" key={r} style={{ "--r": r } as React.CSSProperties}>
          {groupSteps(row).map((group, g) => (
            <Fragment key={g}>
              {g > 0 && <Wire />}
              {group[0]!.cf ? (
                <div className="flow-cf">
                  <span className="flow-cf-label">{t.hub}</span>
                  {group.map((s, i) => (
                    <Fragment key={i}>
                      {i > 0 && <Wire />}
                      {step(s, i)}
                    </Fragment>
                  ))}
                </div>
              ) : (
                step(group[0]!, 0)
              )}
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}
