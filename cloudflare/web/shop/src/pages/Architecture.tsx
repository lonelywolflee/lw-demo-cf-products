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
const SPREAD = 30;
/** 가로로 꺾는 가장 아래 자리가 다음 줄의 윗변에서 떨어진 거리 */
const JOG = 15;
/** 같은 틈을 지나는 선과 선 사이의 간격 */
const TRACK = 10;
/** 꺾이는 모서리의 반지름 */
const CORNER = 8;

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
 * 선은 위 상자의 아랫변에서 아래 상자의 윗변으로 가고, 줄과 줄 사이의 틈에서만 가로로 꺾는다.
 * 사이에 다른 줄이 있으면 그 줄의 상자 사이(또는 바깥)로 지나가 상자를 가로지르지 않는다.
 * 같은 틈을 지나는 선에는 서로 다른 자리(track)를 주어 겹치지 않게 한다.
 */
function buildLines(root: HTMLElement, edges: TraceEdge[]): Line[] {
  const base = root.getBoundingClientRect();
  const boxes = new Map<string, Box>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-arch]")) {
    const r = el.getBoundingClientRect();
    boxes.set(el.dataset.arch!, { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, cx: (r.left + r.right) / 2 - base.left });
  }
  // 같은 높이에 놓인 상자들을 한 줄로 묶는다. 줄 번호가 곧 그 줄 위에 있는 틈의 번호다.
  const rows: Box[][] = [];
  for (const box of [...boxes.values()].sort((p, q) => p.t - q.t || p.l - q.l)) {
    const row = rows.find((r) => Math.abs(r[0]!.t - box.t) < 8);
    if (row) row.push(box);
    else rows.push([box]);
  }
  const rowOf = (box: Box) => rows.findIndex((row) => row.includes(box));

  type End = { key: string; side: "t" | "b"; box: Box; other: number; x: number };
  /** 틈 하나에서 가로로 움직이는 구간. y는 자리를 정한 뒤에 채운다 */
  type Run = { channel: number; from: number; to: number; y: number };
  type Plan = { edge: TraceEdge; start: End; end: End; sameRow: boolean; reversed: boolean; x: number; runs: Run[] };

  const plans: Plan[] = edges.flatMap((edge) => {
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
    return [{ edge, start, end, sameRow, reversed: up, x: 0, runs: [] }];
  });

  // 같은 변에 닿는 선들을 상대편의 위치 순으로 나란히 놓아 서로 엇갈리지 않게 한다.
  const sides = new Map<string, End[]>();
  for (const plan of plans) {
    for (const end of [plan.start, plan.end]) {
      const id = `${end.key}:${end.side}`;
      sides.set(id, [...(sides.get(id) ?? []), end]);
    }
  }
  for (const ends of sides.values()) {
    ends.sort((p, q) => p.other - q.other);
    const room = ends[0]!.box.r - ends[0]!.box.l - 56;
    const step = ends.length > 1 ? Math.min(SPREAD, room / (ends.length - 1)) : 0;
    ends.forEach((end, i) => (end.x = end.box.cx + (i - (ends.length - 1) / 2) * step));
  }
  for (const plan of plans) plan.x = plan.start.x;

  // 줄을 위에서 아래로 훑으며, 상자에 막힌 선을 그 줄의 틈으로 옮긴다.
  rows.forEach((row, channel) => {
    const top = Math.min(...row.map((box) => box.t));
    const bottom = Math.max(...row.map((box) => box.b));
    // 이 줄을 지나갈 수 있는 자리: 줄의 양쪽 바깥과 상자 사이의 틈
    const lanes = [row[0]!.l - 24, ...row.slice(1).map((box, i) => (row[i]!.r + box.l) / 2), row.at(-1)!.r + 24];
    const users = new Map<number, Plan[]>();
    for (const plan of plans) {
      if (plan.sameRow || top < plan.start.box.b || bottom > plan.end.box.t) continue;
      if (!row.some((box) => plan.x > box.l - 14 && plan.x < box.r + 14)) continue;
      // 돌아가는 거리가 같으면 도착할 상자와 가까운 틈을 골라, 선들이 한 틈에 몰리지 않게 한다.
      const cost = (c: number) => Math.abs(c - plan.x) + Math.abs(c - plan.end.x) + Math.abs(c - plan.end.x) / 1000;
      const lane = lanes.reduce((best, c, i) => (cost(c) < cost(lanes[best]!) ? i : best), 0);
      users.set(lane, [...(users.get(lane) ?? []), plan]);
    }
    for (const [lane, group] of users) {
      // 출발 위치 순으로 나란히 놓으면 틈 안에서 선이 서로 넘어가지 않는다.
      group.sort((p, q) => p.x - q.x);
      group.forEach((plan, i) => {
        const x = lanes[lane]! + (i - (group.length - 1) / 2) * TRACK;
        plan.runs.push({ channel, from: plan.x, to: x, y: 0 });
        plan.x = x;
      });
    }
  });
  for (const plan of plans) {
    const channel = rowOf(plan.end.box);
    if (plan.sameRow) plan.runs.push({ channel, from: plan.start.x, to: plan.end.x, y: 0 });
    else if (Math.abs(plan.x - plan.end.x) > 1) plan.runs.push({ channel, from: plan.x, to: plan.end.x, y: 0 });
  }

  // 틈마다 가로 구간에 자리를 준다. 오른쪽으로 가는 선은 출발이 오른쪽일수록, 왼쪽으로 가는 선은
  // 출발이 왼쪽일수록 위쪽 자리를 주면 같은 상자에서 나온 선끼리 넘어가지 않는다.
  rows.forEach((row, channel) => {
    const runs = plans.flatMap((plan) => plan.runs.filter((run) => run.channel === channel));
    const right = runs.filter((run) => run.to >= run.from).sort((p, q) => q.from - p.from);
    const left = runs.filter((run) => run.to < run.from).sort((p, q) => p.from - q.from);
    const tracks: Run[][] = [];
    for (const run of [...right, ...left]) {
      const [lo, hi] = [Math.min(run.from, run.to) - TRACK, Math.max(run.from, run.to) + TRACK];
      const free = tracks.find((track) => track.every((other) => Math.max(other.from, other.to) < lo || Math.min(other.from, other.to) > hi));
      if (free) free.push(run);
      else tracks.push([run]);
    }
    const top = Math.min(...row.map((box) => box.t));
    tracks.forEach((track, i) => track.forEach((run) => (run.y = top - JOG - (tracks.length - 1 - i) * TRACK)));
  });

  return plans.map((plan) => {
    const points: Pt[] = [{ x: plan.start.x, y: plan.sameRow ? plan.start.box.t - GAP : plan.start.box.b + GAP }];
    for (const run of plan.runs) points.push({ x: run.from, y: run.y }, { x: run.to, y: run.y });
    points.push({ x: plan.end.x, y: plan.end.box.t - GAP });
    if (plan.reversed) points.reverse();
    return { d: roundedPath(points), ...badgeSpot(points), one: plan.edge.one === true };
  });
}

/** 구성도. 경로를 고르면 그 경로가 지나가는 상자만 남기고 선과 순서 번호를 그린다. */
function ArchMap({ selected, onSelect }: { selected: number | null; onSelect: (i: number | null) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const scenario = selected === null ? undefined : scenarios[selected];
  const active = new Set(scenario?.trace.flatMap((e) => [e.from, e.to]));
  const always = new Set(tiers.flatMap((tier) => tier.nodes.filter((n) => n.always).map((n) => n.key)));
  /** on: 고른 경로가 지나는 상자. base: 모든 요청이 거치므로 흐리게 하지 않는 상자. */
  const state = (key: string) => (scenario ? (active.has(key) ? "on" : always.has(key) ? "base" : "off") : undefined);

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
                      {n.always && <span className="arch-always">{t.archAlways}</span>}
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
/** @param scenario 주소의 s 값(1부터). 고른 경로를 주소에 남겨 새로 고침하거나 미리 열어둘 수 있게 한다. */
export function Architecture({ scenario }: { scenario: string | null }) {
  const index = Number(scenario) - 1;
  const selected = scenario !== null && scenarios[index] ? index : null;
  // 경로를 바꿀 때마다 방문 기록이 쌓이지 않도록 현재 항목을 교체한다.
  const setSelected = (i: number | null) => window.location.replace(i === null ? "#/architecture" : `#/architecture?s=${i + 1}`);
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
