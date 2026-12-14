import { useLayoutEffect, useRef, useState } from "react";
import { findProduct } from "../catalog.ts";
import { Flow } from "../components/Flow.tsx";
import { actors, definitions, scenarios, tiers, zone, type TraceEdge } from "../site-architecture.ts";
import { t } from "../strings.ts";

const two = (n: number) => String(n).padStart(2, "0");

const nodes = tiers.flatMap((tier) => tier.nodes);
/** 구성도의 상자 이름. 같은 제품의 상자가 둘 이상이면(Workers, R2) 자원 이름을 붙여 구분한다. */
const labels = new Map<string, string>([
  ...actors.map((a) => [a.key, a.name] as const),
  ...nodes.map((n) => {
    const name = findProduct(n.productId)?.name ?? n.productId;
    const shared = nodes.filter((other) => other.productId === n.productId).length > 1;
    return [n.key, shared ? `${name} · ${n.resource}` : name] as const;
  }),
]);

type Box = { l: number; r: number; t: number; b: number; cx: number };
type Pt = { x: number; y: number };
type Line = { d: string; x: number; y: number; one: boolean };

/** 선이 상자에 닿는 지점과 상자 사이의 간격 */
const GAP = 4;
/** 한 변에 선이 여럿 닿을 때 선 사이의 간격 */
const SPREAD = 28;
/** 가로로 꺾는 위치가 다음 줄의 윗변에서 떨어진 거리 */
const JOG = 18;
/** 겹치는 선을 서로 떼어 놓는 간격 */
const LANE = 7;
/** 꺾이는 모서리의 반지름 */
const CORNER = 10;

/** 꺾은선을 모서리가 둥근 path로 만든다. */
function roundedPath(points: Pt[]): string {
  let d = `M${points[0]!.x} ${points[0]!.y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [prev, at, next] = [points[i - 1]!, points[i]!, points[i + 1]!];
    const before = Math.hypot(at.x - prev.x, at.y - prev.y);
    const after = Math.hypot(next.x - at.x, next.y - at.y);
    const r = Math.min(CORNER, before / 2, after / 2);
    if (r < 1) continue;
    const enter = { x: at.x - ((at.x - prev.x) / before) * r, y: at.y - ((at.y - prev.y) / before) * r };
    const leave = { x: at.x + ((next.x - at.x) / after) * r, y: at.y + ((next.y - at.y) / after) * r };
    d += `L${enter.x} ${enter.y}Q${at.x} ${at.y} ${leave.x} ${leave.y}`;
  }
  const last = points.at(-1)!;
  return `${d}L${last.x} ${last.y}`;
}

/** 꺾은선에서 번호를 둘 자리. 가장 긴 구간의 가운데가 다른 선과 덜 겹친다. */
function badgeSpot(points: Pt[]): Pt {
  let best = { x: points[0]!.x, y: points[0]!.y, length: -1 };
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length > best.length) best = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, length };
  }
  return best;
}

/**
 * 선택한 경로의 선을 상자의 실제 위치에서 계산한다.
 * 선은 위 상자의 아랫변에서 아래 상자의 윗변으로 가고, 줄 사이의 빈 곳에서만 가로로 꺾는다.
 * 사이에 다른 줄이 있으면 그 줄의 상자와 상자 사이(또는 바깥)로 지나가 상자를 가로지르지 않는다.
 */
function buildLines(root: HTMLElement, edges: TraceEdge[]): Line[] {
  const base = root.getBoundingClientRect();
  const boxes = new Map<string, Box>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-arch]")) {
    const r = el.getBoundingClientRect();
    boxes.set(el.dataset.arch!, { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, cx: (r.left + r.right) / 2 - base.left });
  }
  // 같은 높이에 놓인 상자들을 한 줄로 묶는다.
  const rows: Box[][] = [];
  for (const box of [...boxes.values()].sort((p, q) => p.t - q.t || p.l - q.l)) {
    const row = rows.find((r) => Math.abs(r[0]!.t - box.t) < 8);
    if (row) row.push(box);
    else rows.push([box]);
  }

  type End = { key: string; side: "t" | "b"; box: Box; other: number; x: number };
  const plans = edges.flatMap((edge, index) => {
    const a = boxes.get(edge.from);
    const b = boxes.get(edge.to);
    if (!a || !b) return [];
    // 위에 있는 상자에서 아래로 그린다. 방향이 반대면 마지막에 뒤집는다.
    const down = b.t >= a.b - 1;
    const up = a.t >= b.b - 1;
    const [topKey, top, bottomKey, bottom] = up ? [edge.to, b, edge.from, a] : [edge.from, a, edge.to, b];
    const sameRow = !down && !up;
    const start: End = { key: topKey, side: sameRow ? "t" : "b", box: top, other: bottom.cx, x: top.cx };
    const end: End = { key: bottomKey, side: "t", box: bottom, other: top.cx, x: bottom.cx };
    return [{ edge, index, start, end, sameRow, reversed: up }];
  });

  // 같은 변에 닿는 선들을 상대편의 위치 순으로 나란히 놓아 서로 덜 엇갈리게 한다.
  const sides = new Map<string, End[]>();
  for (const plan of plans) {
    for (const end of [plan.start, plan.end]) {
      const id = `${end.key}:${end.side}`;
      sides.set(id, [...(sides.get(id) ?? []), end]);
    }
  }
  for (const ends of sides.values()) {
    ends.sort((p, q) => p.other - q.other);
    const room = ends[0]!.box.r - ends[0]!.box.l - 48;
    const step = ends.length > 1 ? Math.min(SPREAD, room / (ends.length - 1)) : 0;
    ends.forEach((end, i) => (end.x = end.box.cx + (i - (ends.length - 1) / 2) * step));
  }

  return plans.map(({ edge, index, start, end, sameRow, reversed }) => {
    const shift = ((index % 3) - 1) * LANE;
    const points: Pt[] = [];
    if (sameRow) {
      const y = Math.min(start.box.t, end.box.t) - JOG - shift;
      points.push({ x: start.x, y: start.box.t - GAP }, { x: start.x, y }, { x: end.x, y }, { x: end.x, y: end.box.t - GAP });
    } else {
      let x = start.x;
      points.push({ x, y: start.box.b + GAP });
      for (const row of rows) {
        const top = Math.min(...row.map((box) => box.t));
        const bottom = Math.max(...row.map((box) => box.b));
        if (top < start.box.b || bottom > end.box.t) continue;
        if (!row.some((box) => x > box.l - 12 && x < box.r + 12)) continue;
        // 이 줄을 지나갈 수 있는 자리: 상자 사이의 틈과 줄의 양쪽 바깥
        const lanes = [row[0]!.l - 22, ...row.slice(1).map((box, i) => (row[i]!.r + box.l) / 2), row.at(-1)!.r + 22];
        const lane = lanes.reduce((best, c) => (Math.abs(c - x) + Math.abs(c - end.x) < Math.abs(best - x) + Math.abs(best - end.x) ? c : best)) + shift;
        const y = top - JOG - shift;
        points.push({ x, y }, { x: lane, y });
        x = lane;
      }
      if (Math.abs(x - end.x) > 1) {
        const y = end.box.t - JOG - shift;
        points.push({ x, y }, { x: end.x, y });
      }
      points.push({ x: end.x, y: end.box.t - GAP });
    }
    if (reversed) points.reverse();
    return { d: roundedPath(points), ...badgeSpot(points), one: edge.one === true };
  });
}

/** 구성도. 경로를 고르면 그 경로가 지나가는 상자만 남기고 선과 순서 번호를 그린다. */
function ArchMap({ selected, onSelect }: { selected: number | null; onSelect: (i: number | null) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const scenario = selected === null ? undefined : scenarios[selected];
  const active = new Set(scenario?.trace.flatMap((e) => [e.from, e.to]));
  const state = (key: string) => (scenario ? (active.has(key) ? "on" : "off") : undefined);

  useLayoutEffect(() => {
    const root = stage.current;
    if (!root || !scenario) {
      setLines([]);
      return;
    }
    const measure = () => setLines(buildLines(root, scenario.trace));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [scenario]);

  return (
    <section className="arch-map" aria-label={t.archMapLabel}>
      <div className="arch-pick">
        <div className="chips" role="group" aria-label={t.archTraceLabel}>
          <button type="button" className="chip" aria-pressed={selected === null} onClick={() => onSelect(null)}>
            {t.archTraceAll}
          </button>
          {scenarios.map((s, i) => (
            <button type="button" className="chip" key={s.short} aria-pressed={selected === i} onClick={() => onSelect(i)}>
              <span className="chip-num">{two(i + 1)}</span>
              {s.short}
            </button>
          ))}
        </div>
        {scenario ? (
          <ol className="arch-trace" aria-live="polite">
            {scenario.trace.map((e, i) => (
              <li key={`${e.from}-${e.to}`}>
                <span className="arch-trace-num">{i + 1}</span>
                {labels.get(e.from)}
                <span className="arch-trace-arrow" aria-hidden="true">
                  {e.one ? "→" : "↔"}
                </span>
                {labels.get(e.to)}
              </li>
            ))}
          </ol>
        ) : (
          <p className="arch-hint">{t.archTraceHint}</p>
        )}
      </div>

      <div className={scenario ? "arch-stage tracing" : "arch-stage"} ref={stage}>
        <ul className="arch-actors">
          {actors.map((a) => (
            <li key={a.key} data-arch={a.key} data-state={state(a.key)}>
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
                  <li key={n.key}>
                    <a href={`#/products/${n.productId}`} data-arch={n.key} data-state={state(n.key)}>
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
        {/* 선은 장식이다. 같은 내용을 위의 목록(arch-trace)이 글로 전한다. */}
        <svg className="arch-wires" key={selected ?? "all"} aria-hidden="true">
          <defs>
            <marker id="arch-head" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 10 5 0 10Z" />
            </marker>
          </defs>
          {lines.map((line, i) => (
            <g key={i} style={{ "--i": i } as React.CSSProperties}>
              <path className="arch-wire" d={line.d} pathLength={1} markerEnd="url(#arch-head)" markerStart={line.one ? undefined : "url(#arch-head)"} />
              <g className="arch-wire-num">
                <circle cx={line.x} cy={line.y} r={11} />
                <text x={line.x} y={line.y} dy="0.36em">
                  {i + 1}
                </text>
              </g>
            </g>
          ))}
        </svg>
      </div>
      <p className="flow-note">{t.archMapNote}</p>
    </section>
  );
}

/** 이 사이트가 실제로 쓰는 Cloudflare 제품의 구성도와 요청 경로. 내용은 site-architecture.ts에 있다. */
export function Architecture() {
  const [selected, setSelected] = useState<number | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const showOnMap = (i: number) => {
    setSelected(i);
    map.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <article className="page wrap arch">
      <div className="page-head">
        <p className="eyebrow">{t.archEyebrow}</p>
        <h1>{t.archTitle}</h1>
        <p className="lead">{t.archLead}</p>
      </div>

      <div ref={map}>
        <ArchMap selected={selected} onSelect={setSelected} />
      </div>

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
                <button type="button" className="link" onClick={() => showOnMap(i)}>
                  {t.archTraceShow}
                </button>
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
