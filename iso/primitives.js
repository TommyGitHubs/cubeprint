// @ts-check
// Building blocks for components. Every primitive draws into an SVG group whose
// (0,0) is the CENTER OF THE GROUND TILE the node stands on. Up is -y.
//
// A component's render() usually calls ONE block primitive (hexBlock, slabBlock,
// cylinder, pedestal...) plus optional icon / pill. Keep components declarative.
import { COLORS, INK, TONES } from "./tokens.js";
import { ICONS } from "./icons.js";

const NS = "http://www.w3.org/2000/svg";
const FONT = '"JetBrains Mono", ui-monospace, Menlo, monospace';

/**
 * Create an SVG element.
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {Element} [parent]
 * @returns {SVGElement}
 */
export function el(tag, attrs = {}, parent) {
  const n = /** @type {SVGElement} */ (document.createElementNS(NS, tag));
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) n.setAttribute(k, String(v));
  if (parent) parent.appendChild(n);
  return n;
}

/** @param {number[][]} a */
const pts = (a) => a.map((p) => p.join(",")).join(" ");
const EDGE = { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" };

/** @param {string | undefined} c */
export const palette = (c) => COLORS[/** @type {keyof COLORS} */ (c)] ?? COLORS.blue;

/** Soft ground shadow. */
export function shadow(g, rx, ry, y = 6) {
  el("ellipse", { cx: 0, cy: y, rx, ry, fill: "rgba(0,0,0,.08)" }, g);
}

/** Draw a named icon from iso/icons.js centered at (x, y). */
export function icon(g, name, x = 0, y = 0, scale = 1) {
  const draw = ICONS[name];
  if (!draw) return;
  const ig = /** @type {SVGGElement} */ (el("g", {
    transform: `translate(${x},${y}) scale(${scale})`,
    fill: "none", stroke: INK, "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round",
  }, g));
  draw(ig, el);
}

/**
 * Centered multi-line text. "\n" in `str` starts a new line.
 * @param {Element} g @param {number} x @param {number} y @param {string} str
 * @param {{size?: number, weight?: number, color?: string, lineHeight?: number}} [o]
 */
export function text(g, x, y, str, o = {}) {
  const { size = 12, weight = 800, color = INK, lineHeight = 13 } = o;
  const lines = String(str ?? "").split("\n");
  lines.forEach((line, i) => {
    const t = el("text", {
      x, y: y + i * lineHeight - ((lines.length - 1) * lineHeight) / 2,
      "text-anchor": "middle", "dominant-baseline": "middle",
      "font-size": size, "font-weight": weight, fill: color, "font-family": FONT,
    }, g);
    t.textContent = line;
  });
}

/**
 * Hexagonal prism — the main "service" look. Icon + label sit on the top face.
 * @param {Element} g
 * @param {{w?: number, h?: number, d?: number, color?: string, label?: string, icon?: string}} o
 *   w/h = width/height of the top hexagon, d = side height.
 */
export function hexBlock(g, o = {}) {
  const { w = 104, h = 52, d = 22, color, label = "", icon: ic } = o;
  const [top, side, dark] = palette(color);
  const hw = w / 2, qw = w / 4, hh = h / 2, ty = -d; // top-face center y
  shadow(g, hw * 1.02, hh * 0.85, hh * 0.35);
  el("polygon", { points: pts([[-hw, ty], [-qw, ty + hh], [-qw, hh], [-hw, 0]]), fill: side, ...EDGE }, g);
  el("polygon", { points: pts([[-qw, ty + hh], [qw, ty + hh], [qw, hh], [-qw, hh]]), fill: dark, ...EDGE }, g);
  el("polygon", { points: pts([[qw, ty + hh], [hw, ty], [hw, 0], [qw, hh]]), fill: side, ...EDGE }, g);
  el("polygon", { points: pts([[-hw, ty], [-qw, ty - hh], [qw, ty - hh], [hw, ty], [qw, ty + hh], [-qw, ty + hh]]), fill: top, ...EDGE }, g);
  faceContent(g, ty, label, ic);
}

/**
 * Square box (isometric cuboid). Good for queues, streams, storage buckets.
 * @param {Element} g
 * @param {{a?: number, d?: number, color?: string, label?: string, icon?: string}} o  a = half width of the top diamond.
 */
export function boxBlock(g, o = {}) {
  const { a = 52, d = 26, color, label = "", icon: ic } = o;
  const [top, side, dark] = palette(color);
  const b = a / 2, ty = -d;
  shadow(g, a * 1.02, b * 1.05, b * 0.3);
  el("polygon", { points: pts([[-a, ty], [0, ty + b], [0, b], [-a, 0]]), fill: side, ...EDGE }, g);
  el("polygon", { points: pts([[0, ty + b], [a, ty], [a, 0], [0, b]]), fill: dark, ...EDGE }, g);
  el("polygon", { points: pts([[-a, ty], [0, ty - b], [a, ty], [0, ty + b]]), fill: top, ...EDGE }, g);
  faceContent(g, ty, label, ic);
}

/**
 * Low beveled slab — the default "box" look (AWS services, queues, streams…).
 * The top face carries an inset panel with the icon; the label is written ON the
 * front-left face (following the perspective) and `sub` on the front-right face.
 * @param {Element} g
 * @param {{a?: number, d?: number, color?: string, label?: string, sub?: string, icon?: string}} o
 *   a = half width of the top diamond, d = side height (grows to fit a 2-line label).
 */
export function slabBlock(g, o = {}) {
  const { a = 58, color, label = "", sub = "", icon: ic } = o;
  const [top, side, dark] = palette(color);
  const b = a / 2;
  const lines = label ? String(label).split("\n") : [];
  const longest = Math.max(1, ...lines.map((l) => l.length));
  // monospace ≈ 0.62em per char; keep the label inside ~85% of the face width
  const size = Math.max(7.5, Math.min(11, (a * 0.85) / (longest * 0.62)));
  const d = Math.max(o.d ?? 22, lines.length * (size + 1) + 9);
  const ty = -d;

  shadow(g, a * 1.02, b * 1.05, b * 0.3);
  el("polygon", { points: pts([[-a, ty], [0, ty + b], [0, b], [-a, 0]]), fill: side, ...EDGE }, g);
  el("polygon", { points: pts([[0, ty + b], [a, ty], [a, 0], [0, b]]), fill: dark, ...EDGE }, g);
  el("polygon", { points: pts([[-a, ty], [0, ty - b], [a, ty], [0, ty + b]]), fill: top, ...EDGE }, g);

  // inset panel + highlight on its back edges = bevel
  const ia = a * 0.72, ib = ia / 2;
  el("polygon", { points: pts([[-ia, ty], [0, ty - ib], [ia, ty], [0, ty + ib]]), fill: mix(top, "#ffffff", 0.5), stroke: INK, "stroke-width": 1.4, "stroke-linejoin": "round" }, g);
  el("polyline", { points: pts([[-ia, ty + 2], [0, ty - ib + 2], [ia, ty + 2]]), fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.8 }, g);
  if (ic) icon(g, ic, 0, ty - 1, 1.15);

  // face centers: left = (-a/2, (ty+b)/2), right = (a/2, same)
  const fy = (ty + b) / 2;
  if (lines.length) faceText(g, -a / 2, fy, lines, "1,0.5", size, 800);
  if (sub) faceText(g, a / 2, fy, [String(sub)], "1,-0.5", Math.min(8.5, (a * 0.8) / (String(sub).length * 0.62)), 700);
}

/** Lines of text sheared onto an isometric side face ("1,0.5" = left face, "1,-0.5" = right face). */
function faceText(g, cx, cy, lines, shear, size, weight) {
  const t = el("g", { transform: `translate(${cx},${cy}) matrix(${shear},0,1,0,0)` }, g);
  lines.forEach((line, i) => {
    const n = el("text", {
      x: 0, y: (i - (lines.length - 1) / 2) * (size + 1),
      "text-anchor": "middle", "dominant-baseline": "middle",
      "font-size": +size.toFixed(2), "font-weight": weight, fill: INK, "font-family": FONT,
    }, t);
    n.textContent = line;
  });
}

/** Blend two #rrggbb colors; k = share of `b`. */
function mix(a, b, k) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("");
}

/** Icon + label stacked on a top face centered at (0, ty). */
function faceContent(g, ty, label, ic) {
  const lines = label ? String(label).split("\n").length : 0;
  if (ic) icon(g, ic, 0, ty - (lines > 1 ? 13 : lines ? 9 : 0), 0.95);
  if (lines) text(g, 0, ty + (ic ? (lines > 1 ? 9 : 8) : 0), label);
}

/**
 * Cylinder (database, blob store). Label is NOT drawn on it — use pill() beside it.
 * @param {Element} g
 * @param {{rx?: number, ry?: number, hgt?: number, color?: string, icon?: string}} o
 */
export function cylinder(g, o = {}) {
  const { rx = 34, ry = 14, hgt = 44, color = "purple", icon: ic = "db" } = o;
  const [top, side] = palette(color);
  shadow(g, rx + 8, ry + 3, 4);
  el("path", { d: `M${-rx} ${-hgt} V0 A${rx} ${ry} 0 0 0 ${rx} 0 V${-hgt}`, fill: side, ...EDGE }, g);
  el("ellipse", { cx: 0, cy: -hgt, rx, ry, fill: top, ...EDGE }, g);
  if (ic) icon(g, ic, 0, -hgt / 2 + 6, 1);
}

/**
 * Flat pedestal slab (stand for clients / devices).
 * @param {Element} g @param {{w?: number, d?: number, color?: string}} o  w = half width.
 */
export function pedestal(g, o = {}) {
  const { w = 74, d = 10, color = "sand" } = o;
  const [top, side, dark] = palette(color);
  const h = w / 2, ty = -d;
  el("polygon", { points: pts([[-w, ty], [0, ty + h], [0, h], [-w, 0]]), fill: side, ...EDGE }, g);
  el("polygon", { points: pts([[0, ty + h], [w, ty], [w, 0], [0, h]]), fill: dark, ...EDGE }, g);
  el("polygon", { points: pts([[-w, ty], [0, ty - h], [w, ty], [0, ty + h]]), fill: top, ...EDGE }, g);
  return ty;
}

/** A phone standing upright; (x, y) = where it touches the ground. */
export function phone(g, x = 0, y = 0) {
  const p = el("g", { transform: `translate(${x - 8},${y})` }, g);
  el("polygon", { points: "0,0 26,-13 26,-71 0,-58", fill: "#3a3a3a", ...EDGE }, p);
  el("polygon", { points: "-7,-4 0,0 0,-58 -7,-62", fill: INK }, p);
  el("polygon", { points: "3,-6 23,-16 23,-66 3,-56", fill: "#eef2fb" }, p);
  el("polygon", { points: "7,-30 19,-36 19,-32 7,-26", fill: "#c3b4ef" }, p);
  el("polygon", { points: "7,-40 16,-44.5 16,-40.5 7,-36", fill: "#c3b4ef" }, p);
}

/**
 * A phone standing upright, seen from the BACK so its camera layout shows.
 * Brands are told apart by camera layout and body tint only — no logos.
 * @param {Element} g @param {number} x @param {number} y  where it touches the ground
 * @param {"iphone"|"android"|"huawei"} brand
 */
export function phoneBack(g, x = 0, y = 0, brand = "iphone") {
  const BODY = { iphone: "#e6e1d8", android: "#d9d2ee", huawei: "#cfe0cf" };
  const p = el("g", { transform: `translate(${x - 8},${y})` }, g);
  el("polygon", { points: "-7,-4 0,0 0,-58 -7,-62", fill: INK }, p);
  // local coords on the back plane: u ∈ [0, 26] across, v ∈ [-58, 0] up → sheared onto the face
  const f = el("g", { transform: "matrix(1,-0.5,0,1,0,0)" }, p);
  el("rect", { x: 0, y: -58, width: 26, height: 58, rx: 4, fill: BODY[brand] ?? BODY.iphone, ...EDGE }, f);
  const lens = (cx, cy, r) => {
    el("circle", { cx, cy, r, fill: "#3a3a3a", stroke: INK, "stroke-width": 1.2 }, f);
    el("circle", { cx: cx - r * 0.3, cy: cy - r * 0.3, r: r * 0.28, fill: "#fff", opacity: 0.7 }, f);
  };
  const flash = (cx, cy) => el("circle", { cx, cy, r: 1.1, fill: "#fbe6a6", stroke: INK, "stroke-width": 0.8 }, f);
  if (brand === "android") {
    for (const cy of [-51, -43.5, -36]) lens(6.5, cy, 3);
    flash(12.5, -51);
  } else if (brand === "huawei") {
    el("circle", { cx: 13, cy: -45, r: 8.5, fill: "#9fb59f", stroke: INK, "stroke-width": 1.5 }, f);
    for (const [cx, cy] of [[9.8, -48.2], [16.2, -48.2], [9.8, -41.8], [16.2, -41.8]]) lens(cx, cy, 2.3);
  } else {
    el("rect", { x: 2.5, y: -55.5, width: 14, height: 14, rx: 3.5, fill: "#cfc8bb", stroke: INK, "stroke-width": 1.4 }, f);
    lens(6.6, -51.4, 2.9);
    lens(6.6, -45.6, 2.9);
    lens(12.4, -48.5, 2.9);
    flash(13, -53.3);
  }
}

/** A desktop monitor standing on the ground at (x, y). */
export function monitor(g, x = 0, y = 0) {
  const p = el("g", { transform: `translate(${x},${y})` }, g);
  el("polygon", { points: "-6,0 6,-6 10,-4 -2,2", fill: "#3a3a3a", ...EDGE }, p);
  el("path", { d: "M2 -2V-16", stroke: INK, "stroke-width": 4 }, p);
  el("polygon", { points: "-30,-14 34,-46 34,-90 -30,-58", fill: "#3a3a3a", ...EDGE }, p);
  el("polygon", { points: "-26,-18 30,-46 30,-86 -26,-58", fill: "#eef2fb" }, p);
  el("polygon", { points: "-20,-30 10,-45 10,-41 -20,-26", fill: "#c3b4ef" }, p);
  el("polygon", { points: "-20,-40 20,-60 20,-56 -20,-36", fill: "#c3b4ef" }, p);
}

/**
 * A browser window standing upright, facing front-left; (x, y) = where it touches the ground.
 * Tab bar with traffic-light dots, an address bar and two content blocks.
 */
export function browserWindow(g, x = 0, y = 0) {
  const W = 78, H = 56;
  const p = el("g", { transform: `translate(${x - W / 2},${y + W / 4})` }, g);
  // thickness on the left edge
  el("polygon", { points: `-5,-3 0,0 0,${-H} -5,${-H - 3}`, fill: INK }, p);
  // local coords: u ∈ [0, W] across, v ∈ [-H, 0] up → sheared onto the face
  const f = el("g", { transform: "matrix(1,-0.5,0,1,0,0)" }, p);
  el("rect", { x: 0, y: -H, width: W, height: H, rx: 3, fill: "#eef2fb", ...EDGE }, f);
  el("path", { d: `M0 ${-H + 9}H${W}`, stroke: INK, "stroke-width": 1.5 }, f);
  for (const [i, c] of ["#ec9a90", "#f3cd5e", "#a9d68b"].entries()) el("circle", { cx: 5 + i * 5, cy: -H + 4.5, r: 1.6, fill: c, stroke: INK, "stroke-width": 0.8 }, f);
  el("rect", { x: 21, y: -H + 2, width: W - 26, height: 5, rx: 2.5, fill: "#fff", stroke: INK, "stroke-width": 0.9 }, f);
  el("rect", { x: 5, y: -H + 14, width: W - 10, height: 10, rx: 1.5, fill: "#c3b4ef" }, f);
  el("rect", { x: 5, y: -H + 29, width: (W - 14) / 2, height: H - 34, rx: 1.5, fill: "#cfdcf8" }, f);
  el("rect", { x: W / 2 + 2, y: -H + 29, width: (W - 14) / 2, height: H - 34, rx: 1.5, fill: "#cfdcf8" }, f);
}

/** A tablet standing upright (landscape); (x, y) = where it touches the ground. */
export function tablet(g, x = 0, y = 0) {
  const p = el("g", { transform: `translate(${x - 24},${y + 12})` }, g);
  el("polygon", { points: "-5,-3 0,0 0,-38 -5,-41", fill: INK }, p);
  el("polygon", { points: "0,0 52,-26 52,-64 0,-38", fill: "#3a3a3a", ...EDGE }, p);
  el("polygon", { points: "4,-4 48,-26 48,-60 4,-38", fill: "#eef2fb" }, p);
  el("polygon", { points: "9,-13 43,-30 43,-26 9,-9", fill: "#c3b4ef" }, p);
  el("polygon", { points: "9,-22 32,-33.5 32,-29.5 9,-18", fill: "#c3b4ef" }, p);
  el("polygon", { points: "9,-31 22,-37.5 22,-33.5 9,-27", fill: "#cfdcf8" }, p);
}

/**
 * A standing person (user / actor); (x, y) = where the feet touch the ground.
 * @param {Element} g @param {number} x @param {number} y @param {string} [color] block color key for the shirt
 */
export function person(g, x = 0, y = 0, color = "blue") {
  const [top, side] = palette(color);
  const p = el("g", { transform: `translate(${x},${y})` }, g);
  el("path", { d: "M-15 0V-22A15 13 0 0 1 15 -22V0A15 6 0 0 1-15 0Z", fill: side, ...EDGE }, p);
  el("path", { d: "M-15 -22A15 13 0 0 1 15 -22", fill: "none", stroke: top, "stroke-width": 3, opacity: 0.9 }, p);
  el("circle", { cx: 0, cy: -46, r: 10, fill: "#f6e3cf", ...EDGE }, p);
  el("path", { d: "M-10 -48A10 10 0 0 1 10 -48Q4 -53-10 -48Z", fill: INK }, p);
}

/**
 * Rounded label pill. Width is estimated from the text (monospace).
 * @param {Element} g @param {number} x @param {number} y @param {string} str
 * @param {{tone?: string, icon?: string}} [o]
 */
export function pill(g, x, y, str, o = {}) {
  const { tone = "plain", icon: ic } = o;
  const s = String(str ?? "");
  const w = s.length * 6.9 + (ic ? 34 : 22);
  const pg = el("g", {}, g);
  el("rect", { x: x - w / 2, y: y - 12, width: w, height: 24, rx: 12, fill: TONES[/** @type {keyof TONES} */ (tone)] ?? tone, stroke: INK, "stroke-width": 1.5 }, pg);
  if (ic) {
    const t = el("text", { x: x - w / 2 + 14, y: y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 11, "font-family": FONT, fill: INK }, pg);
    t.textContent = ic;
  }
  text(pg, x + (ic ? 7 : 0), y + 1, s, { size: 11, weight: 700 });
  return pg;
}
