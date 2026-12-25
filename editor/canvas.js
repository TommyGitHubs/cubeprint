// @ts-check
// The isometric canvas: draws the current page and handles mouse/keyboard on it.
import { el, pill, text } from "../iso/primitives.js";
import { toScreen, toGrid, atScreen } from "../iso/projection.js";
import { FLOWS, INK, COLORS, WIRES, WIRE_DASHED } from "../iso/tokens.js";
import { linkId, visibleAt } from "../iso/schema.js";
import { state, page, mutate, emit, freshId } from "./store.js";
import { registry } from "./registry.js";
import { syncIntro } from "./intro.js";

/** @type {SVGSVGElement} */ let svg;
/** @type {SVGGElement} */ let world;
/** @type {SVGGElement} */ let scene;
/** @type {SVGGElement} */ let overlay;
/** @type {SVGGElement} */ let connG; // draw.io-style connection handles around the hovered block
/** @type {string | null} */ let hoverId = null;
/** world-space mouse position (for connect preview) */
let mouse = { x: 0, y: 0 };
/** @type {null | {from: [number, number], to: [number, number]}} */
let regionDraft = null;

const GRID = 40; // tiles drawn in each direction

// ------------------------------------------------------------------ mount
/** @param {SVGSVGElement} el_ */
export function mountCanvas(el_) {
  svg = el_;
  // keep the drawing centered when the canvas is resized (side panels dragged, window resized)
  let last = null;
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (last && width && height && last.width && last.height) {
      state.view.x += (width - last.width) / 2;
      state.view.y += (height - last.height) / 2;
      applyView();
    }
    last = { width, height };
  }).observe(svg);
  const defs = el("defs", {}, svg);
  // one arrowhead pair per wire color: arr-<key> (end) and arr-<key>-s (start)
  for (const [key, color] of Object.entries({ ...WIRES, dashed: WIRE_DASHED })) for (const [id, orient] of [[`arr-${key}`, "auto"], [`arr-${key}-s`, "auto-start-reverse"]]) {
    const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient }, defs);
    el("path", { d: "M0 0 10 5 0 10Z", fill: color }, m);
  }
  world = /** @type {SVGGElement} */ (el("g", {}, svg));
  const grid = el("g", { stroke: "#e6dfd1", "stroke-width": 1, "pointer-events": "none" }, world);
  for (let i = -GRID; i <= GRID; i++) {
    const a = toScreen(i - 0.5, -GRID - 0.5), b = toScreen(i - 0.5, GRID - 0.5);
    el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y }, grid);
    const c = toScreen(-GRID - 0.5, i - 0.5), d = toScreen(GRID - 0.5, i - 0.5);
    el("line", { x1: c.x, y1: c.y, x2: d.x, y2: d.y }, grid);
  }
  scene = /** @type {SVGGElement} */ (el("g", {}, world));
  overlay = /** @type {SVGGElement} */ (el("g", { "pointer-events": "none" }, world));
  connG = /** @type {SVGGElement} */ (el("g", {}, world));

  svg.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  svg.addEventListener("wheel", onWheel, { passive: false });
  svg.addEventListener("dblclick", onDblClick);
  svg.addEventListener("dragover", (e) => e.preventDefault());
  svg.addEventListener("drop", onDrop);
}

export function applyView() {
  const { x, y, k } = state.view;
  world.setAttribute("transform", `translate(${x},${y}) scale(${k})`);
}

// ------------------------------------------------------------------ render
export function renderCanvas() {
  if (!svg || !state.doc) return;
  applyView();
  scene.replaceChildren();
  overlay.replaceChildren();
  drawScene(scene, { interactive: true });
  syncIntro(scene, state, page());
  drawOverlay();
  drawConnectors();
  if (state.paused) svg.pauseAnimations();
  else svg.unpauseAnimations();
}

/**
 * Draw the current page into `root`.
 * @param {SVGGElement} root
 * @param {{interactive?: boolean}} o
 */
function drawScene(root, o) {
  const p = page();
  const present = state.mode === "present";
  const step = state.step;
  const vis = visibleAt(p, step);
  const shown = (id) => vis.has(id);
  // in design mode with a step previewed, hidden things are ghosted instead of removed
  const ghost = !present && step >= 0;
  const keep = (id) => shown(id) || ghost;
  const fade = (g, id) => !shown(id) && g.setAttribute("opacity", "0.16");

  const nodes = new Map(p.nodes.map((n) => [n.id, n]));

  // regions
  for (const r of p.regions ?? []) {
    if (!keep(r.id)) continue;
    const g = el("g", { "data-kind": "region", "data-id": r.id, class: "region" }, root);
    const [x0, x1] = [Math.min(r.from[0], r.to[0]) - 0.5, Math.max(r.from[0], r.to[0]) + 0.5];
    const [y0, y1] = [Math.min(r.from[1], r.to[1]) - 0.5, Math.max(r.from[1], r.to[1]) + 0.5];
    const c = [toScreen(x0, y0), toScreen(x1, y0), toScreen(x1, y1), toScreen(x0, y1)];
    const [, side, dark] = COLORS[/** @type {keyof COLORS} */ (r.color ?? "orange")] ?? COLORS.orange;
    el("polygon", { points: c.map((q) => `${q.x},${q.y}`).join(" "), fill: side, "fill-opacity": 0.18, stroke: dark, "stroke-width": 1.8, "stroke-dasharray": "8 6", "stroke-linejoin": "round" }, g);
    if (r.label) pill(g, c[3].x + 20 + r.label.length * 3.5, c[3].y - 4, r.label, { tone: side });
    fade(g, r.id);
  }

  // links + packets
  const activeFlows = flowsFor(p, step);
  const linkG = el("g", {}, root);
  const packetG = el("g", { "pointer-events": "none" }, root);
  for (const l of p.links ?? []) {
    const a = nodes.get(l.from), b = nodes.get(l.to);
    if (!a || !b) continue;
    const visible = shown(a.id) && shown(b.id);
    if (!visible && !ghost) continue;
    const id = linkId(l);
    const d = linkPath(a, b, l.curve ?? 0);
    const dashed = l.style === "dashed";
    const arrows = l.arrows ?? (dashed ? "end" : "both");
    const sel = state.sel?.kind === "link" && state.sel.id === id;
    const tint = l.color && l.color in WIRES ? l.color : dashed ? "dashed" : "ink";
    const g = el("g", { "data-kind": "link", "data-id": id }, linkG);
    // selection is a halo under the wire, so its own color stays visible while picking one
    if (sel) el("path", { d, stroke: "#4b7bec", "stroke-opacity": 0.35, "stroke-width": 10, "stroke-linecap": "round", fill: "none" }, g);
    el("path", { d, stroke: "transparent", "stroke-width": 16, fill: "none", class: "hit" }, g);
    el("path", {
      d, fill: "none",
      stroke: tint === "dashed" ? WIRE_DASHED : WIRES[/** @type {keyof WIRES} */ (tint)],
      "stroke-width": 2.2,
      "stroke-dasharray": dashed ? "6 5" : null,
      "marker-end": arrows !== "none" ? `url(#arr-${tint})` : null,
      "marker-start": arrows === "both" ? `url(#arr-${tint}-s)` : null,
    }, g);
    if (!visible) { g.setAttribute("opacity", "0.16"); continue; }
    if (l.flow && activeFlows.has(id)) {
      const f = FLOWS[/** @type {keyof FLOWS} */ (l.flow)];
      const len = pathLength(d);
      const dur = Math.max(1.1, len / 150);
      const c = el("circle", { r: 5.5, fill: f?.color ?? "#fff", stroke: INK, "stroke-width": 1.5, "data-packet": id }, packetG);
      el("animateMotion", {
        dur: `${dur.toFixed(2)}s`, repeatCount: "indefinite", path: d, calcMode: "linear",
        keyPoints: l.reverse ? "1;0" : "0;1", keyTimes: "0;1",
        begin: `-${((hash(id) % 100) / 100) * dur}s`,
      }, c);
    }
  }

  // nodes, back to front
  const ordered = [...p.nodes].sort((m, n) => m.at[0] + m.at[1] - (n.at[0] + n.at[1]) || m.at[0] - n.at[0]);
  for (const n of ordered) {
    if (!keep(n.id)) continue;
    const s = atScreen(n.at);
    const k = nodeScale(n);
    const g = /** @type {SVGGElement} */ (el("g", { transform: `translate(${s.x},${s.y})${k === 1 ? "" : ` scale(${k})`}`, "data-kind": "node", "data-id": n.id, class: "node" }, root));
    drawNode(g, n);
    fade(g, n.id);
  }

  // labels (pills) on top
  for (const lb of p.labels ?? []) {
    if (!keep(lb.id)) continue;
    const s = atScreen(lb.at);
    const g = el("g", { "data-kind": "label", "data-id": lb.id, class: "node" }, root);
    pill(g, s.x, s.y, lb.text, { tone: lb.tone, icon: lb.icon });
    fade(g, lb.id);
  }

  if (o.interactive && !p.nodes.length && !(p.labels ?? []).length) {
    text(root, 0, 0, "Drag a component from the left, or edit the JSON file", { size: 13, weight: 500, color: "#9b9386" });
  }
}

/** Size multiplier of a node (its optional "scale" field). */
export const nodeScale = (n) => (typeof n.scale === "number" && n.scale > 0 ? n.scale : 1);
export const SCALE_RANGE = /** @type {const} */ ([0.4, 3]);

/** Draw one node with its component; unknown types get a placeholder. */
export function drawNode(g, n) {
  const def = registry.get(n.type);
  if (!def) return placeholder(g, `? ${n.type}`);
  try {
    def.render(g, { ...n, label: n.label ?? def.defaults?.label ?? "", color: n.color ?? def.defaults?.color ?? "blue" });
  } catch (err) {
    console.error(`render ${n.type}:`, err);
    g.replaceChildren();
    placeholder(g, `✕ ${n.type}`);
  }
}

function placeholder(g, label) {
  el("polygon", { points: "-48,0 0,-24 48,0 0,24", fill: "#f8cfca", stroke: "#d9776c", "stroke-width": 2, "stroke-dasharray": "5 4" }, g);
  text(g, 0, 0, label, { size: 11 });
}

/** Which link ids animate right now. */
function flowsFor(p, step) {
  const all = (p.links ?? []).filter((l) => l.flow).map(linkId);
  if (step < 0 || !p.steps?.length) return new Set(all);
  const st = p.steps[step];
  return new Set(st?.flows ?? all);
}

function center(n) {
  const def = registry.get(n.type);
  const s = atScreen(n.at);
  const k = nodeScale(n);
  return { x: s.x, y: s.y - (def?.lift ?? 18) * k, r: (def?.radius ?? 50) * k };
}

const WIRE_GAP = 6; // px between a block's outline and the end of a wire (the arrow tip reaches ~3px further)

/**
 * Wire between two blocks. Each end stops just outside the block's DRAWN outline, so the
 * block (painted after the wires) never covers the arrowhead.
 */
function linkPath(a, b, curve) {
  const A = center(a), B = center(b);
  const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  // curved wires leave towards their control point
  const C = { x: (A.x + B.x) / 2 - uy * curve, y: (A.y + B.y) / 2 + ux * curve };
  const aim = (from, to) => {
    const l = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return { x: (to.x - from.x) / l, y: (to.y - from.y) / l };
  };
  const ua = curve ? aim(A, C) : { x: ux, y: uy }, ub = curve ? aim(B, C) : { x: -ux, y: -uy };
  let ra = edgeDistance(a, A, ua) + WIRE_GAP, rb = edgeDistance(b, B, ub) + WIRE_GAP;
  const room = Math.max(L - 16, L / 2); // blocks (nearly) touching: keep a short wire instead of a flipped one
  if (ra + rb > room) { const f = room / (ra + rb); ra *= f; rb *= f; }
  const pa = { x: A.x + ua.x * ra, y: A.y + ua.y * ra };
  const pb = { x: B.x + ub.x * rb, y: B.y + ub.y * rb };
  if (!curve) return `M${r1(pa.x)} ${r1(pa.y)} L${r1(pb.x)} ${r1(pb.y)}`;
  return `M${r1(pa.x)} ${r1(pa.y)} Q${r1(C.x)} ${r1(C.y)} ${r1(pb.x)} ${r1(pb.y)}`;
}

/** Distance from `c` (the block's attach point) to where the ray `u` last leaves the drawn block. */
function edgeDistance(n, c, u) {
  const s = atScreen(n.at), k = nodeScale(n);
  const ox = (c.x - s.x) / k, oy = (c.y - s.y) / k; // ray origin in the block's own coordinates
  let far = 0;
  for (const [x1, y1, x2, y2] of outline(n)) {
    const ex = x2 - x1, ey = y2 - y1, det = ex * u.y - ey * u.x;
    if (Math.abs(det) < 1e-9) continue;
    const t = (ex * (y1 - oy) - ey * (x1 - ox)) / det; // along the ray
    const v = (u.x * (y1 - oy) - u.y * (x1 - ox)) / det; // along the segment
    if (v >= 0 && v <= 1 && t > far) far = t;
  }
  return far ? far * k : c.r;
}

/** Outline segments per component (dropped with the old definition on hot reload), then per look. @type {WeakMap<object, Map<string, number[][]>>} */
const outlines = new WeakMap();

/** Edges [x1, y1, x2, y2] of every shape a block draws, unscaled, relative to its ground tile center. */
function outline(n) {
  const def = registry.get(n.type);
  if (!def) return [];
  let cache = outlines.get(def);
  if (!cache) outlines.set(def, (cache = new Map()));
  const key = JSON.stringify([n.label, n.color, n.props]);
  const hit = cache.get(key);
  if (hit) return hit;

  const probe = /** @type {SVGGElement} */ (el("g", { visibility: "hidden" }, svg));
  drawNode(probe, n);
  const inv = probe.getCTM()?.inverse();
  /** @type {number[][]} */ const segs = [];
  for (const shape of /** @type {NodeListOf<SVGGeometryElement>} */ (probe.querySelectorAll("polygon, path, rect, ellipse, circle"))) {
    const fill = shape.getAttribute("fill") ?? "";
    const ctm = shape.getCTM();
    if (fill.startsWith("rgba") || !inv || !ctm) continue; // soft shadows hide nothing
    const m = inv.multiply(ctm);
    const poly = shape instanceof SVGPolygonElement ? [...shape.points] : samplePoints(shape);
    const q = poly.map((pt) => new DOMPoint(pt.x, pt.y).matrixTransform(m));
    q.forEach((pt, i) => { const w = q[(i + 1) % q.length]; segs.push([pt.x, pt.y, w.x, w.y]); });
  }
  probe.remove();
  if (cache.size > 200) cache.clear(); // labels being typed
  cache.set(key, segs);
  return segs;
}

/** @param {SVGGeometryElement} shape */
function samplePoints(shape) {
  const len = shape.getTotalLength(), N = 32;
  return Array.from({ length: N }, (_, i) => shape.getPointAtLength((len * i) / N));
}
const r1 = (v) => Math.round(v * 10) / 10;

function pathLength(d) {
  const n = d.match(/-?[\d.]+/g)?.map(Number) ?? [];
  return Math.hypot(n[n.length - 2] - n[0], n[n.length - 1] - n[1]);
}

function hash(s) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

// ------------------------------------------------------------------ overlay (selection, drafts)
function drawOverlay() {
  if (state.mode === "present") return;
  const s = state.sel;
  if (s && s.kind !== "link") {
    const target = /** @type {SVGGraphicsElement | null} */ (scene.querySelector(`[data-kind="${s.kind}"][data-id="${CSS.escape(s.id)}"]`));
    if (target) {
      const b = target.getBBox();
      const m = target.transform.baseVal.consolidate()?.matrix;
      const sc = m?.a ?? 1;
      const x = b.x * sc + (m?.e ?? 0) - 8, y = b.y * sc + (m?.f ?? 0) - 8, w = b.width * sc + 16, h = b.height * sc + 16;
      el("rect", { x, y, width: w, height: h, rx: 10, class: "sel-ring" }, overlay);
      const corners = [[x, y, "nwse"], [x + w, y, "nesw"], [x, y + h, "nesw"], [x + w, y + h, "nwse"]];
      // node corners are resize grips (drag to scale the block)
      const grip = s.kind === "node";
      for (const [cx, cy, cur] of corners) el("rect", {
        x: cx - 5, y: cy - 5, width: 10, height: 10, rx: 2, class: grip ? "handle grip" : "handle",
        "pointer-events": grip ? "all" : undefined, "data-handle": grip ? "scale" : undefined, style: grip ? `cursor:${cur}-resize` : undefined,
      }, overlay);
    }
  }
  if (state.connectFrom) {
    const n = page().nodes.find((q) => q.id === state.connectFrom);
    if (n) {
      const c = center(n);
      el("circle", { cx: c.x, cy: c.y, r: c.r, class: "sel-ring" }, overlay);
      el("line", { x1: c.x, y1: c.y, x2: mouse.x, y2: mouse.y, stroke: "#4b7bec", "stroke-width": 2, "stroke-dasharray": "6 5" }, overlay);
    }
  }
  if (regionDraft) {
    const [x0, x1] = [Math.min(regionDraft.from[0], regionDraft.to[0]) - 0.5, Math.max(regionDraft.from[0], regionDraft.to[0]) + 0.5];
    const [y0, y1] = [Math.min(regionDraft.from[1], regionDraft.to[1]) - 0.5, Math.max(regionDraft.from[1], regionDraft.to[1]) + 0.5];
    const c = [toScreen(x0, y0), toScreen(x1, y0), toScreen(x1, y1), toScreen(x0, y1)];
    el("polygon", { points: c.map((q) => `${q.x},${q.y}`).join(" "), fill: "rgba(75,123,236,.1)", stroke: "#4b7bec", "stroke-width": 2, "stroke-dasharray": "6 5" }, overlay);
  }
}

// ------------------------------------------------------------------ connection handles (draw.io style)
// Hover a block → a dashed frame appears around it with 4 yellow handles, one per grid axis.
//   click a handle → add a copy of the block 5 tiles that way, already linked
//   drag a handle  → drop on a block to link to it, or on empty ground to add a linked copy there
const DIRS = /** @type {Record<string, [number, number]>} */ ({ "x+": [1, 0], "y-": [0, -1], "x-": [-1, 0], "y+": [0, 1] });
const CONN_GAP = 5;

/** Where the handle for direction `d` sits around node `n` (world px) and which way it points. */
function connPos(n, d, k = 1) {
  const c = center(n), a = toScreen(0, 0), b = toScreen(...DIRS[d]);
  const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
  const r = c.r + 16 * k; // k = arrow scale, so the gap stays the same on screen
  return { x: c.x + ux * r, y: c.y + uy * r * 0.8, ux, uy };
}

function drawConnectors() {
  if (!connG) return;
  connG.replaceChildren();
  if (state.mode === "present" || state.tool !== "select") return;
  const k = Math.min(2.5, 1 / state.view.k); // constant size on screen
  if (drag?.kind === "wire") {
    const t = drag.target && page().nodes.find((q) => q.id === drag.target);
    if (t) { const c = center(t); el("circle", { cx: c.x, cy: c.y, r: c.r + 6, class: "sel-ring conn-target", "pointer-events": "none" }, connG); }
    return;
  }
  if (drag || !hoverId) return;
  const n = page().nodes.find((q) => q.id === hoverId);
  if (!n) return;
  // dashed iso frame around the block; its edge midpoints are the 4 handles (one per grid axis)
  const c = center(n);
  const P = Object.fromEntries(Object.keys(DIRS).map((d) => [d, connPos(n, d, k)]));
  const corner = (a, b) => `${r1(P[a].x + P[b].x - c.x)},${r1(P[a].y + P[b].y - c.y)}`;
  el("polygon", {
    points: [corner("x+", "y-"), corner("x+", "y+"), corner("x-", "y+"), corner("x-", "y-")].join(" "),
    class: "conn-frame", "pointer-events": "none",
    "stroke-width": r1(1.5 * k * 10) / 10, "stroke-dasharray": `${r1(6 * k)} ${r1(5 * k)}`,
  }, connG);
  for (const d of Object.keys(DIRS)) {
    const p = P[d];
    const g = el("g", {
      transform: `translate(${r1(p.x)},${r1(p.y)}) scale(${r1(k * 10) / 10})`,
      class: "conn", "data-connector": d, "data-node": n.id,
    }, connG);
    el("title", {}, g).textContent = "Click: add a linked copy · Drag: connect to a block";
    el("circle", { r: 14, fill: "transparent" }, g); // generous hit area
    el("circle", { r: 6.5, class: "conn-dot" }, g);
  }
}

/** Is there a block within `gap` tiles (chebyshev) of `at`? */
const occupied = (at, gap = 3) => page().nodes.some((q) => Math.max(Math.abs(q.at[0] - at[0]), Math.abs(q.at[1] - at[1])) < gap);

/** Add a block like `src` at tile `at`, link src → it, select it. */
function addLinkedCopy(src, at) {
  const id = freshId(src.type);
  mutate((_d, p) => {
    p.nodes.push({ id, type: src.type, at, color: src.color, scale: src.scale });
    (p.links ??= []).push({ from: src.id, to: id });
    if (state.step >= 0 && p.steps?.[state.step]) (p.steps[state.step].show ??= []).push(id);
  });
  state.sel = { kind: "node", id };
}

/** Link two blocks unless they are already linked (either way). */
function linkBlocks(from, to) {
  const links = page().links ?? [];
  const existing = links.find((l) => (l.from === from && l.to === to) || (l.from === to && l.to === from));
  if (!existing) mutate((_d, p) => (p.links ??= []).push({ from, to }));
  state.sel = { kind: "link", id: existing ? linkId(existing) : `${from}->${to}` };
}

/** Finish a handle drag / click. */
function endWire(e) {
  const { from, dir, moved, target } = drag;
  drag = null;
  state.connectFrom = null;
  hoverId = null;
  const src = page().nodes.find((q) => q.id === from);
  if (!src) return emit();
  if (!moved) {
    const [vx, vy] = DIRS[dir];
    let at = /** @type {[number, number]} */ ([src.at[0] + vx * CONN_GAP, src.at[1] + vy * CONN_GAP]);
    for (let i = 0; i < 12 && occupied(at); i++) at = [at[0] + vx, at[1] + vy];
    addLinkedCopy(src, at);
  } else if (target) linkBlocks(from, target);
  else if (svg.contains(/** @type {Node} */ (e.target))) addLinkedCopy(src, tileAt(e));
  emit();
}

// ------------------------------------------------------------------ geometry helpers
function worldPt(e) {
  const r = svg.getBoundingClientRect();
  return { x: (e.clientX - r.left - state.view.x) / state.view.k, y: (e.clientY - r.top - state.view.y) / state.view.k };
}
/** @returns {[number, number]} */
function tileAt(e) {
  const w = worldPt(e);
  const g = toGrid(w.x, w.y);
  return [Math.round(g.gx), Math.round(g.gy)];
}
function hitOf(e) {
  const t = /** @type {Element} */ (e.target).closest("[data-kind]");
  return t ? { kind: /** @type {any} */ (t.getAttribute("data-kind")), id: /** @type {string} */ (t.getAttribute("data-id")) } : null;
}

/** Fit the whole page in view. */
export function fit() {
  const p = page();
  const pts = [...p.nodes.map((n) => atScreen(n.at)), ...(p.labels ?? []).map((l) => atScreen(l.at)), ...(p.regions ?? []).flatMap((r) => [atScreen(r.from), atScreen(r.to)])];
  const r = svg.getBoundingClientRect();
  if (!pts.length || !r.width) {
    state.view = { x: r.width / 2, y: r.height / 2, k: 1 };
    return applyView();
  }
  const minX = Math.min(...pts.map((q) => q.x)) - 110, maxX = Math.max(...pts.map((q) => q.x)) + 110;
  const minY = Math.min(...pts.map((q) => q.y)) - 110, maxY = Math.max(...pts.map((q) => q.y)) + 90;
  const left = state.mode === "present" ? 0 : 56; // keep clear of the tool bar
  const w = r.width - left;
  const k = Math.max(0.35, Math.min(1.4, Math.min(w / (maxX - minX), r.height / (maxY - minY))));
  state.view = { k, x: left + w / 2 - ((minX + maxX) / 2) * k, y: r.height / 2 - ((minY + maxY) / 2) * k };
  applyView();
}

/** Zoom by a factor around a screen point (default: center). */
export function zoomBy(f, cx, cy) {
  const r = svg.getBoundingClientRect();
  cx ??= r.width / 2;
  cy ??= r.height / 2;
  const k = Math.max(0.25, Math.min(3, state.view.k * f));
  const wx = (cx - state.view.x) / state.view.k, wy = (cy - state.view.y) / state.view.k;
  state.view = { k, x: cx - wx * k, y: cy - wy * k };
  applyView();
  emit();
}

/** Tile at the center of the view. @returns {[number, number]} */
export function centerTile() {
  const r = svg.getBoundingClientRect();
  const g = toGrid((r.width / 2 - state.view.x) / state.view.k, (r.height / 2 - state.view.y) / state.view.k);
  return [Math.round(g.gx), Math.round(g.gy)];
}

// ------------------------------------------------------------------ editing actions
/** Nearest tile to `at` that is at least `gap` tiles away from every block. @returns {[number, number]} */
export function freeTileNear(at, gap = 4) {
  const taken = page().nodes.map((n) => n.at);
  const free = (x, y) => taken.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) >= gap);
  for (let r = 0; r < 30; r++)
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(at[0] + dx, at[1] + dy)) return [at[0] + dx, at[1] + dy];
  return at;
}

/** Add a node of `type` at tile `at` and select it. */
export function addNode(type, at) {
  const def = registry.get(type);
  if (!def) return;
  const id = freshId(type);
  mutate((_d, p) => {
    p.nodes.push({ id, type, at });
    // while previewing a step, new things appear at that step
    if (state.step >= 0 && p.steps?.[state.step]) (p.steps[state.step].show ??= []).push(id);
  });
  state.sel = { kind: "node", id };
  emit();
}

/** Delete the current selection (and links / step references to it). */
export function deleteSelection() {
  const s = state.sel;
  if (!s) return;
  mutate((_d, p) => {
    if (s.kind === "node") {
      p.nodes = p.nodes.filter((n) => n.id !== s.id);
      const gone = (p.links ?? []).filter((l) => l.from === s.id || l.to === s.id).map(linkId);
      p.links = (p.links ?? []).filter((l) => l.from !== s.id && l.to !== s.id);
      for (const st of p.steps ?? []) if (st.flows) st.flows = st.flows.filter((f) => !gone.includes(f));
    }
    if (s.kind === "label") p.labels = (p.labels ?? []).filter((n) => n.id !== s.id);
    if (s.kind === "region") p.regions = (p.regions ?? []).filter((n) => n.id !== s.id);
    if (s.kind === "link") {
      p.links = (p.links ?? []).filter((l) => linkId(l) !== s.id);
      for (const st of p.steps ?? []) if (st.flows) st.flows = st.flows.filter((f) => f !== s.id);
    }
    for (const st of p.steps ?? []) if (st.show) st.show = st.show.filter((x) => x !== s.id);
  });
  state.sel = null;
  emit();
}

/** Duplicate the selected node one tile to the right. */
export function duplicateSelection() {
  const s = state.sel;
  if (s?.kind !== "node") return;
  const n = page().nodes.find((q) => q.id === s.id);
  if (!n) return;
  const id = freshId(n.id.replace(/-\d+$/, ""));
  mutate((_d, p) => p.nodes.push({ ...structuredClone(n), id, at: [n.at[0] + 2, n.at[1] - 2] }));
  state.sel = { kind: "node", id };
  emit();
}

/** Move the selection by whole tiles (arrow keys). */
export function nudge(dx, dy) {
  const s = state.sel;
  if (!s || s.kind === "link") return;
  mutate((_d, p) => {
    const item = /** @type {any} */ ((s.kind === "node" ? p.nodes : s.kind === "label" ? p.labels : p.regions)?.find((q) => q.id === s.id));
    if (!item) return;
    if (item.at) item.at = [item.at[0] + dx, item.at[1] + dy];
    else {
      item.from = [item.from[0] + dx, item.from[1] + dy];
      item.to = [item.to[0] + dx, item.to[1] + dy];
    }
  }, `nudge:${s.id}`);
}

// ------------------------------------------------------------------ pointer handling
/** @type {any} */ let drag = null;
let spaceDown = false;
window.addEventListener("keydown", (e) => { if (e.code === "Space" && !isTyping()) spaceDown = true; });
window.addEventListener("keyup", (e) => { if (e.code === "Space") spaceDown = false; });
export const isTyping = () => /** @type {HTMLElement} */ (document.activeElement)?.matches?.("input, textarea, select, [contenteditable]") ?? false;

function onDown(e) {
  if (e.button === 2) return;
  /** @type {HTMLElement} */ (document.activeElement)?.blur?.();
  const conn = /** @type {Element} */ (e.target).closest?.("[data-connector]");
  if (conn && state.mode !== "present") {
    e.preventDefault();
    const from = /** @type {string} */ (conn.getAttribute("data-node"));
    drag = { kind: "wire", from, dir: conn.getAttribute("data-connector"), sx: e.clientX, sy: e.clientY, moved: false, target: null };
    state.connectFrom = from;
    return emit();
  }
  const grip = /** @type {Element} */ (e.target).closest?.("[data-handle=scale]");
  if (grip && state.sel?.kind === "node" && state.mode !== "present") return startScale(e);
  const h = hitOf(e);
  const panning = e.button === 1 || state.tool === "hand" || spaceDown || state.mode === "present";
  if (panning) return startPan(e);

  if (state.tool === "connect") {
    if (h?.kind === "node") {
      if (!state.connectFrom) state.connectFrom = h.id;
      else if (h.id !== state.connectFrom) {
        const from = state.connectFrom, to = h.id;
        const exists = (page().links ?? []).some((l) => linkId(l) === `${from}->${to}`);
        if (!exists) mutate((_d, p) => (p.links ??= []).push({ from, to }));
        state.sel = { kind: "link", id: `${from}->${to}` };
        state.connectFrom = e.shiftKey ? to : null;
      }
    } else state.connectFrom = null;
    emit();
    return;
  }

  if (state.tool === "text") {
    const id = freshId("label");
    const at = tileAt(e);
    mutate((_d, p) => (p.labels ??= []).push({ id, text: "label", at }));
    state.sel = { kind: "label", id };
    state.tool = "select";
    emit();
    return;
  }

  if (state.tool === "region") {
    const t = tileAt(e);
    regionDraft = { from: t, to: t };
    drag = { kind: "region-draft" };
    emit();
    return;
  }

  // select tool
  if (h) {
    state.sel = h;
    if (h.kind !== "link") {
      const item = /** @type {any} */ ((h.kind === "node" ? page().nodes : h.kind === "label" ? page().labels : page().regions)?.find((q) => q.id === h.id));
      const w = worldPt(e);
      drag = { kind: "move", sel: h, start: toGrid(w.x, w.y), orig: structuredClone(item) };
    }
    emit();
  } else {
    state.sel = null;
    emit();
    startPan(e);
  }
}

/** Drag a corner grip: the block's scale follows the pointer's distance from its center. */
function startScale(e) {
  const id = /** @type {string} */ (state.sel?.id);
  const n = page().nodes.find((q) => q.id === id);
  if (!n) return;
  const c = center(n), w = worldPt(e);
  drag = { kind: "scale", id, c, d0: Math.max(8, Math.hypot(w.x - c.x, w.y - c.y)), k0: nodeScale(n) };
}

function startPan(e) {
  drag = { kind: "pan", sx: e.clientX, sy: e.clientY, vx: state.view.x, vy: state.view.y };
  svg.classList.add("panning");
}

function onMove(e) {
  if (!svg) return;
  mouse = worldPt(e);
  if (state.connectFrom && !drag) emit();
  if (!drag) return trackHover(e);
  if (drag.kind === "pan") {
    state.view.x = drag.vx + e.clientX - drag.sx;
    state.view.y = drag.vy + e.clientY - drag.sy;
    applyView();
  } else if (drag.kind === "move") {
    const g = toGrid(mouse.x, mouse.y);
    const dx = Math.round(g.gx - drag.start.gx), dy = Math.round(g.gy - drag.start.gy);
    const { sel, orig } = drag;
    mutate((_d, p) => {
      const item = /** @type {any} */ ((sel.kind === "node" ? p.nodes : sel.kind === "label" ? p.labels : p.regions)?.find((q) => q.id === sel.id));
      if (!item) return;
      if (orig.at) item.at = [orig.at[0] + dx, orig.at[1] + dy];
      else {
        item.from = [orig.from[0] + dx, orig.from[1] + dy];
        item.to = [orig.to[0] + dx, orig.to[1] + dy];
      }
    }, `drag:${sel.id}`);
  } else if (drag.kind === "wire") {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
    const t = /** @type {Element} */ (e.target).closest?.('[data-kind="node"]');
    const tid = t && svg.contains(t) ? t.getAttribute("data-id") : null;
    drag.target = tid && tid !== drag.from ? tid : null;
    emit();
  } else if (drag.kind === "scale") {
    const d = Math.hypot(mouse.x - drag.c.x, mouse.y - drag.c.y);
    const k = Math.round(Math.min(SCALE_RANGE[1], Math.max(SCALE_RANGE[0], (drag.k0 * d) / drag.d0)) * 20) / 20;
    mutate((_d, p) => {
      const item = p.nodes.find((q) => q.id === drag.id);
      if (item) item.scale = k === 1 ? undefined : k;
    }, `scale:${drag.id}`);
  } else if (drag.kind === "region-draft" && regionDraft) {
    regionDraft.to = tileAt(e);
    emit();
  }
}

/** Which block's handles to show: the one under the pointer, kept while the pointer is near it. */
function trackHover(e) {
  if (state.mode === "present" || state.tool !== "select") return;
  const t = /** @type {Element} */ (e.target).closest?.('[data-connector], [data-kind="node"]');
  let id = t && svg.contains(t) ? t.getAttribute("data-node") ?? t.getAttribute("data-id") : null;
  if (!id && hoverId) {
    const n = page().nodes.find((q) => q.id === hoverId);
    if (n && svg.contains(/** @type {Node} */ (e.target))) {
      const c = center(n);
      if (Math.hypot(mouse.x - c.x, (mouse.y - c.y) / 0.8) < c.r + 34 * Math.min(2.5, 1 / state.view.k)) id = hoverId;
    }
  }
  if (id !== hoverId) { hoverId = id; drawConnectors(); }
}

function onUp(e) {
  if (drag?.kind === "wire") return endWire(e);
  if (drag?.kind === "region-draft" && regionDraft) {
    const r = regionDraft;
    regionDraft = null;
    const id = freshId("region");
    const from = /** @type {[number, number]} */ ([Math.min(r.from[0], r.to[0]), Math.min(r.from[1], r.to[1])]);
    const to = /** @type {[number, number]} */ ([Math.max(r.from[0], r.to[0]), Math.max(r.from[1], r.to[1])]);
    mutate((_d, p) => (p.regions ??= []).push({ id, label: "region", from, to, color: "orange" }));
    state.sel = { kind: "region", id };
    state.tool = "select";
    emit();
  }
  if (drag?.kind === "pan") svg.classList.remove("panning");
  drag = null;
}

function onWheel(e) {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) {
    const r = svg.getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
  } else {
    state.view.x -= e.deltaX;
    state.view.y -= e.deltaY;
    applyView();
  }
}

function onDblClick(e) {
  const h = hitOf(e);
  if (!h || state.mode === "present") return;
  state.sel = h;
  state.tab = "inspect";
  emit();
  // focus the label/text field in the inspector
  setTimeout(() => /** @type {HTMLElement|null} */ (document.querySelector('[data-bind="label"], [data-bind="text"]'))?.focus(), 30);
}

function onDrop(e) {
  e.preventDefault();
  const type = e.dataTransfer?.getData("text/iso-type");
  if (type) addNode(type, tileAt(e));
}

// ------------------------------------------------------------------ export
/** Standalone SVG text of the current page (everything visible). @param {{grid?: boolean}} [o] */
export const exportSVG = (o = {}) => new XMLSerializer().serializeToString(exportScene(o).out);

/**
 * Standalone SVG element of the current page.
 * @param {{grid?: boolean, step?: number, area?: DOMRect}} [o]
 *   grid: draw the isometric floor grid behind the diagram (default true)
 *   step: what Present mode shows at that step (default -1 = everything)
 *   area: part of the page to frame (default: what is drawn)
 * @returns {{out: SVGSVGElement, area: DOMRect}}
 */
export function exportScene(o = {}) {
  const withGrid = o.grid ?? true;
  const out = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg", { xmlns: "http://www.w3.org/2000/svg" })));
  out.appendChild(svg.querySelector("defs")?.cloneNode(true) ?? el("defs"));
  const g = /** @type {SVGGElement} */ (el("g", {}, out));
  const { step: keepStep, mode: keepMode, sel: keepSel } = state;
  state.step = o.step ?? -1;
  state.mode = state.step < 0 ? "design" : "present";
  state.sel = null; // no selection halo in the file
  document.body.appendChild(out); // needed for getBBox
  drawScene(g, { interactive: false });
  state.step = keepStep;
  state.mode = keepMode;
  state.sel = keepSel;
  const b = o.area ?? g.getBBox();
  out.remove();
  const pad = 30;
  out.setAttribute("viewBox", `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
  out.setAttribute("width", String(Math.round(b.width + pad * 2)));
  out.setAttribute("height", String(Math.round(b.height + pad * 2)));
  const x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.width + pad, y1 = b.y + b.height + pad;
  out.insertBefore(el("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: "#faf6ee" }), g);
  if (withGrid) {
    // same lines as the editor floor, only over the exported area (the viewBox crops the rest)
    const grid = el("g", { stroke: "#e6dfd1", "stroke-width": 1 });
    const corners = [toGrid(x0, y0), toGrid(x1, y0), toGrid(x0, y1), toGrid(x1, y1)];
    const lo = (k) => Math.floor(Math.min(...corners.map((c) => c[k]))) - 1;
    const hi = (k) => Math.ceil(Math.max(...corners.map((c) => c[k]))) + 1;
    const gx0 = lo("gx"), gx1 = hi("gx"), gy0 = lo("gy"), gy1 = hi("gy");
    for (let i = gx0; i <= gx1; i++) {
      const a = toScreen(i - 0.5, gy0 - 0.5), c = toScreen(i - 0.5, gy1 - 0.5);
      el("line", { x1: a.x, y1: a.y, x2: c.x, y2: c.y }, grid);
    }
    for (let j = gy0; j <= gy1; j++) {
      const a = toScreen(gx0 - 0.5, j - 0.5), c = toScreen(gx1 - 0.5, j - 0.5);
      el("line", { x1: a.x, y1: a.y, x2: c.x, y2: c.y }, grid);
    }
    out.insertBefore(grid, g);
  }
  return { out, area: b };
}
