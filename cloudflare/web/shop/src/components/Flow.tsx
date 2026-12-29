import { Fragment } from "react";
import { findProduct } from "../catalog.ts";
import type { FlowRow, FlowStep } from "../diagrams.ts";
import { t } from "../strings.ts";

/** 이어지는 Cloudflare 단계를 한 상자로 묶는다. */
function groupSteps(steps: FlowStep[]): FlowStep[][] {
  const groups: FlowStep[][] = [];
  for (const step of steps) {
    const last = groups.at(-1);
    if (step.cf && last?.[0]?.cf) last.push(step);
    else groups.push([step]);
  }
  return groups;
}

/** 단계 사이의 화살표. both는 요청해서 결과를 받아오는 관계다. */
function Wire({ both }: { both: boolean }) {
  return (
    <span className={both ? "flow-wire both" : "flow-wire"} aria-hidden="true">
      <svg viewBox="0 0 40 14">
        <path d={both ? "M9 7H31" : "M2 7H31"} />
        <path className="head" d="M30 2 38 7 30 12Z" />
        {both && <path className="head" d="M10 2 2 7 10 12Z" />}
      </svg>
      <i />
    </span>
  );
}

/**
 * 요청 경로 개념도. 줄마다 왼쪽에서 오른쪽으로 읽는다.
 * 폭이 모자라면 줄바꿈하지 않고 위에서 아래로 읽는 배치로 바뀐다 (styles.css의 container query).
 * lg가 아닌 크기(랜딩 첫 화면, 카드)에서는 노드의 설명을 생략한다. 선 위의 점은 장식이다.
 */
export function Flow({ rows, size = "lg", marks = false }: { rows: FlowRow[]; size?: "lg" | "md" | "sm"; marks?: boolean }) {
  const step = (s: FlowStep, key: number) => (
    <ul className="flow-step" key={key}>
      {s.nodes.map((n) => (
        <li className="flow-node" key={n.label}>
          {size === "lg" && n.productId ? (
            <a className="flow-name" href={`#/products/${n.productId}`}>
              {n.label}
            </a>
          ) : (
            <span className="flow-name">{n.label}</span>
          )}
          {size === "lg" && n.does && <span className="flow-does">{n.does}</span>}
          {marks && n.productId && findProduct(n.productId)?.usedHere && <em className="live">{t.liveHere}</em>}
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`flow flow-${size}`}>
      {rows.map((row, r) => (
        <div className="flow-path" key={r} style={{ "--r": r } as React.CSSProperties}>
          {row.label && <p className="flow-label">{row.label}</p>}
          <div className="flow-row">
            {groupSteps(row.steps).map((group, g) => (
              <Fragment key={g}>
                {g > 0 && <Wire both={group[0]!.both} />}
                {group[0]!.cf ? (
                  <div className="flow-cf">
                    <span className="flow-cf-label">{t.hub}</span>
                    <div className="flow-cf-steps">
                      {group.map((s, i) => (
                        <Fragment key={i}>
                          {i > 0 && <Wire both={s.both} />}
                          {step(s, i)}
                        </Fragment>
                      ))}
                    </div>
                  </div>
                ) : (
                  step(group[0]!, 0)
                )}
              </Fragment>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
