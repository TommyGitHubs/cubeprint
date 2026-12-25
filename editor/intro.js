// @ts-check
// Present mode entrance: what a step adds drops onto the grid block by block,
// then the new wires grow from one block to the other.
//
// The canvas is redrawn from scratch on every emit(), so nothing is stored on the elements:
// each frame looks them up again and poses them for the time elapsed since the step began.
import { linkId, visibleAt } from "../iso/schema.js";

const LEAD = 120; // ms before the first block falls
const DROP = { ms: 520, gap: 170, spread: 1400, height: 240 }; // gap = delay between two blocks, spread = most time the delays may add up to
const WIRE = { ms: 380, gap: 140, spread: 1200 };
const POP = 260; // labels, regions
const MAX_FRAME = 50; // a frame never advances the clock more than this, so a browser hitch delays the show instead of skipping it
const IMPACT = 0.55; // share of DROP.ms spent falling; the rest is the landing wobble

/** @typedef {{t: number, end: number, nodes: Map<string, number>, links: Map<string, number>, pops: Map<string, number>}} Intro  t = time played so far. Maps: id → start (ms). */

/** @type {Intro | null} */ let intro = null;
/** @type {null | {scene: string, step: number}} */ let last = null;
let frame = 0; // pending animation frame
let prev = 0; // time of the frame before it
/** Attributes as drawn, before posing. @type {WeakMap<Element, string>} */
const drawn = new WeakMap();

/**
 * Call after each redraw of the canvas.
 * @param {SVGGElement} root
 * @param {{name: string | null, mode: string, step: number}} state
 * @param {import("../iso/schema.js").Page} page
 */
export function syncIntro(root, state, page) {
  if (state.mode !== "present") { last = intro = null; prev = 0; return; }
  const scene = `${state.name}|${page.id}`;
  if (last?.scene !== scene || last.step !== state.step) {
    const before = last?.scene === scene ? visibleAt(page, last.step) : new Set();
    last = { scene, step: state.step };
    intro = matchMedia("(prefers-reduced-motion: reduce)").matches ? null : planIntro(page, state.step, before);
  }
  if (!intro) return;
  pose(root);
  if (!frame) frame = requestAnimationFrame(function tick(now) {
    frame = 0;
    if (!intro) { prev = 0; return; }
    intro.t += Math.min(MAX_FRAME, Math.max(0, now - (prev || now)));
    prev = now;
    pose(root);
    if (intro) frame = requestAnimationFrame(tick);
    else prev = 0;
  });
}

/** Forget the current step's entrance so the next redraw plays it again. */
export function replayIntro() {
  if (last) last = last.step > 0 ? { ...last, step: last.step - 1 } : null;
}

/** Start times for everything that is visible at `step` but was not in `before`. @returns {Intro | null} */
export function planIntro(page, step, before) {
  const now = visibleAt(page, step);
  const isNew = (id) => now.has(id) && !before.has(id);
  // the order written in the steps' `show` lists; the rest first, back to front
  const order = (page.steps ?? []).flatMap((s) => s.show ?? []);
  const nodes = page.nodes.filter((n) => isNew(n.id))
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || a.at[0] + a.at[1] - (b.at[0] + b.at[1]) || a.at[0] - b.at[0]);
  const ids = new Set(page.nodes.map((n) => n.id));
  const links = (page.links ?? []).filter((l) => ids.has(l.from) && ids.has(l.to) && now.has(l.from) && now.has(l.to) && (isNew(l.from) || isNew(l.to)));
  const labels = (page.labels ?? []).filter((l) => isNew(l.id));
  const regions = (page.regions ?? []).filter((r) => isNew(r.id));
  if (!nodes.length && !links.length && !labels.length && !regions.length) return null;

  /** @param {string[]} list */
  const stagger = (list, from, { gap, spread }) => {
    const g = Math.min(gap, spread / Math.max(1, list.length - 1));
    return new Map(list.map((id, i) => [id, from + i * g]));
  };
  const lastOf = (m, from, ms) => (m.size ? Math.max(...m.values()) + ms : from);

  const drops = stagger(nodes.map((n) => n.id), LEAD, DROP);
  const landed = lastOf(drops, LEAD, DROP.ms * 0.85); // wires start as the last block settles
  const wires = stagger(links.map(linkId), landed, WIRE);
  const pops = new Map([...regions.map((r) => /** @type {[string, number]} */ ([r.id, 0])), ...stagger(labels.map((l) => l.id), landed, WIRE)]);
  const end = Math.max(lastOf(drops, 0, DROP.ms), lastOf(wires, 0, WIRE.ms), lastOf(pops, 0, POP));
  return { t: 0, end, nodes: drops, links: wires, pops };
}

const clamp = (v) => Math.max(0, Math.min(1, v));
const r2 = (v) => Math.round(v * 100) / 100;

/** Pose the canvas at the current time. */
function pose(root) {
  if (!intro) return;
  const cur = intro;
  if (cur.t >= cur.end) intro = null; // this last pass restores everything as drawn
  poseIntro(root, cur);
}

/** Put every element of a drawn page where it belongs at time `it.t`. @param {Element} root @param {Intro} it */
export function poseIntro(root, it) {
  const over = it.t >= it.end;
  const at = (start, ms) => (over ? 1 : clamp((it.t - (start ?? 0)) / ms));
  const cur = over ? done : it;

  for (const g of root.querySelectorAll('[data-kind="node"], [data-kind="label"], [data-kind="region"]')) {
    const id = g.getAttribute("data-id") ?? "";
    if (g.getAttribute("data-kind") === "node") {
      if (cur.nodes.has(id) || drawn.has(g)) drop(g, at(cur.nodes.get(id), DROP.ms));
    } else if (cur.pops.has(id) || drawn.has(g)) {
      base(g, "transform");
      fade(g, at(cur.pops.get(id), POP));
    }
  }
  for (const g of root.querySelectorAll('[data-kind="link"]')) {
    const id = g.getAttribute("data-id") ?? "";
    const path = g.querySelector("path:not(.hit)");
    if (path && (cur.links.has(id) || drawn.has(path))) {
      const p = at(cur.links.get(id), WIRE.ms);
      const e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; // ease in-out
      path.setAttribute("d", partOf(base(path, "d"), e));
      g.setAttribute("visibility", e > 0.02 ? "visible" : "hidden"); // no arrowhead on a zero-length wire
      for (const c of root.querySelectorAll(`[data-packet="${CSS.escape(id)}"]`)) c.setAttribute("visibility", p === 1 ? "visible" : "hidden");
    }
  }
}
/** Nothing left to animate. @type {Pick<Intro, "nodes" | "links" | "pops">} */
const done = { nodes: new Map(), links: new Map(), pops: new Map() };

function base(node, attr) {
  let v = drawn.get(node);
  if (v === undefined) drawn.set(node, (v = node.getAttribute(attr) ?? ""));
  return v;
}

function fade(g, p) {
  if (p === 1) g.removeAttribute("opacity");
  else g.setAttribute("opacity", String(r2(p)));
}

/** Free fall, then a short squash-and-settle on the ground tile. */
function drop(g, p) {
  const tf = base(g, "transform");
  fade(g, clamp(p / 0.2));
  if (p === 1) return g.setAttribute("transform", tf);
  const lift = p < IMPACT ? DROP.height * (1 - (p / IMPACT) ** 2) : 0;
  const u = clamp((p - IMPACT) / (1 - IMPACT));
  const squash = 0.24 * Math.exp(-3 * u) * Math.sin(3 * Math.PI * u);
  g.setAttribute("transform", `translate(0,${r2(-lift)}) ${tf} scale(${(1 + squash / 2).toFixed(3)},${(1 - squash).toFixed(3)})`);
}

/** First `k` (0–1) of a wire path, "M x y L x y" or "M x y Q cx cy x y". */
function partOf(d, k) {
  if (k >= 1) return d;
  const [ax, ay, bx, by, cx, cy] = (d.match(/-?[\d.]+/g) ?? []).map(Number);
  const mix = (a, b) => a + (b - a) * k;
  const qx = mix(ax, bx), qy = mix(ay, by);
  if (cx === undefined) return `M${ax} ${ay} L${r2(qx)} ${r2(qy)}`;
  return `M${ax} ${ay} Q${r2(qx)} ${r2(qy)} ${r2(mix(qx, mix(bx, cx)))} ${r2(mix(qy, mix(by, cy)))}`;
}
