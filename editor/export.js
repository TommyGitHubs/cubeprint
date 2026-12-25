// @ts-check
// Export the current page as SVG, PNG, JPG, PDF or animated GIF. No libraries:
// raster formats draw the exported SVG onto a <canvas>; the PDF is a one-page file that
// embeds that JPG (written by hand below), sized to the diagram.
// Two GIFs (encoder: gif.js): "gif" is a seamless loop of the packets moving along the links,
// "gif-steps" plays the page's steps like Present mode, with the narration under the diagram.
import { el } from "../iso/primitives.js";
import { INK, TONES, WIRES } from "../iso/tokens.js";
import { download } from "./dom.js";
import { buildPalette, gifEncoder } from "./gif.js";
import { state, page } from "./store.js";
import { exportSVG, exportScene } from "./canvas.js";
import { planIntro, poseIntro } from "./intro.js";
import { visibleAt } from "../iso/schema.js";

/** @typedef {"svg" | "png" | "jpg" | "pdf" | "gif" | "gif-steps"} Format */

/** Pixels per SVG unit for raster exports (2 = crisp on retina screens and in print). */
const SCALE = 2;
const GIF = { delay: 5, maxSide: 1920, minLoop: 3, maxLoop: 6 }; // delay = 1/100 s per frame (20 fps), maxSide in px, loops in s
const STEPS = { maxSide: 1600, hold: 8, min: 4, max: 9, charsPerSecond: 25 }; // hold = 1/100 s per frame once the blocks have landed; min/max = s a step stays
const PAPER = "#faf6ee";
const LS_GRID = "iso.export.grid";

/** Whether exports include the floor grid. On by default; remembered per browser. */
export const exportGrid = () => localStorage.getItem(LS_GRID) !== "0";
/** @param {boolean} on */
export const setExportGrid = (on) => localStorage.setItem(LS_GRID, on ? "1" : "0");

/**
 * @param {Format} format
 * @param {(share: number) => void} [onProgress] called with 0–1 while a GIF is being made
 */
export async function exportPage(format, onProgress) {
  const base = `${state.name.split("/").pop()}-${state.pageId}`;
  if (format === "gif-steps") return download(`${base}-steps.gif`, await animateSteps(onProgress), "image/gif");
  const svg = exportSVG({ grid: exportGrid() });
  if (format === "svg") return download(`${base}.svg`, svg, "image/svg+xml");
  if (format === "gif") return download(`${base}.gif`, await animate(svg, onProgress), "image/gif");
  const canvas = await rasterize(svg);
  if (format === "png") return download(`${base}.png`, await toBlob(canvas, "image/png"), "image/png");
  const jpg = await toBlob(canvas, "image/jpeg", 0.95);
  if (format === "jpg") return download(`${base}.jpg`, jpg, "image/jpeg");
  const pdf = jpegToPDF(new Uint8Array(await jpg.arrayBuffer()), canvas.width, canvas.height, state.doc?.title ?? base);
  return download(`${base}.pdf`, pdf, "application/pdf");
}

/** Size of an exported SVG, from its root tag. @param {string} svg */
function sizeOf(svg) {
  const head = svg.slice(0, svg.indexOf(">")); // the root <svg …> tag only
  return { w: Number(head.match(/\swidth="(\d+)"/)?.[1] ?? 800), h: Number(head.match(/\sheight="(\d+)"/)?.[1] ?? 600) };
}

/**
 * @param {string} svg
 * @param {{scale?: number, paper?: boolean}} [o] paper: fill the background first (default true)
 * @returns {Promise<HTMLCanvasElement>}
 */
function rasterize(svg, { scale = SCALE, paper = true } = {}) {
  return new Promise((resolve, reject) => {
    const { w, h } = sizeOf(svg);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(w * scale);
      c.height = Math.round(h * scale);
      const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
      if (paper) {
        ctx.fillStyle = PAPER;
        ctx.fillRect(0, 0, c.width, c.height);
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("could not render the SVG")); };
    img.src = url;
  });
}

/**
 * Animated GIF of an exported page. The page is rasterized once, as two layers: what is under the
 * packets (floor, regions, links) and what is over them (blocks, labels). Each frame is
 * under + packets + over. A page without flows gives a single still frame.
 * @param {string} svg @param {(share: number) => void} [onProgress] @returns {Promise<Blob>}
 */
async function animate(svg, onProgress) {
  const { w, h } = sizeOf(svg);
  const scale = Math.min(SCALE, GIF.maxSide / Math.max(w, h));
  const { under, over, packets, origin } = splitAtPackets(svg);
  const below = await rasterize(under, { scale });
  const above = await rasterize(over, { scale, paper: false });

  const { width, height } = below;
  const ctx = readableCanvas(width, height);
  const loop = loopSeconds(packets.map((p) => p.dur));
  const frames = packets.length ? Math.round((loop * 100) / GIF.delay) : 1;

  /** Pixels at frame `i`. */
  const draw = (/** @type {number} */ i) => {
    // whole rounds per loop → no jump when it restarts
    paint(ctx, { below, above, packets, origin, scale }, (p) => p.phase + (i / frames) * rounds(loop, p.dur));
    return new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
  };

  const samples = [...new Set([0, 0.25, 0.5, 0.75].map((k) => Math.floor(k * frames)))].map(draw);
  const gif = gifEncoder(width, height, buildPalette(samples, colorsOf(packets)), GIF.delay);
  for (let i = 0; i < frames; i++) {
    gif.add(draw(i));
    onProgress?.((i + 1) / frames);
    await breathe();
  }
  return gif.finish();
}

/**
 * Animated GIF of the page's steps, as Present mode plays them: new blocks drop in, new wires grow,
 * then the step stays long enough to read its narration.
 * @param {(share: number) => void} [onProgress] @returns {Promise<Blob>}
 */
async function animateSteps(onProgress) {
  const p = structuredClone(page());
  const steps = p.steps ?? [];
  if (!steps.length) throw new Error("this page has no steps");
  // draw every step now: the user may edit or switch pages while the file is being made
  const grid = exportGrid();
  const { area } = exportScene({ grid });
  const scenes = steps.map((s, i) => {
    const intro = planIntro(p, i, i ? visibleAt(p, i - 1) : new Set());
    const chars = [s.title, s.body, s.keyIdea].join(" ").length;
    const stay = Math.min(STEPS.max, Math.max(STEPS.min, chars / STEPS.charsPerSecond));
    return { out: exportScene({ grid, step: i, area }).out, intro, moving: Math.ceil((intro?.end ?? 0) / (GIF.delay * 10)), still: Math.ceil((stay * 100) / STEPS.hold) };
  });

  const first = serialize(scenes[0].out);
  const { w, h } = sizeOf(first);
  const scale = Math.min(SCALE, STEPS.maxSide / Math.max(w, h));
  const width = Math.round(w * scale), top = Math.round(h * scale);
  const captions = captionStrips(steps, w, scale, width);
  const ctx = readableCanvas(width, top + captions[0].height);
  const { height } = ctx.canvas;

  /** The two layers of a scene; a layer that did not change since the last call is not drawn again. */
  const cache = { under: "", over: "", /** @type {any} */ below: null, /** @type {any} */ above: null };
  const layers = async (/** @type {SVGSVGElement} */ out) => {
    const { under, over, packets, origin } = splitAtPackets(serialize(out));
    if (under !== cache.under) cache.below = await rasterize(under, { scale });
    if (over !== cache.over) cache.above = await rasterize(over, { scale, paper: false });
    cache.under = under;
    cache.over = over;
    return { below: cache.below, above: cache.above, packets, origin, scale };
  };
  /** Pixels of a scene, `time` seconds into the GIF. */
  const draw = (/** @type {Layers} */ scene, /** @type {number} */ step, /** @type {number} */ time) => {
    paint(ctx, scene, (q) => q.phase + time / q.dur);
    ctx.drawImage(captions[step], 0, top);
    return new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
  };

  /** @type {Uint32Array[]} */ const samples = [];
  /** @type {Set<number>} */ const colors = new Set();
  for (const [i, s] of scenes.entries()) { // as drawn, before any pose
    const scene = await layers(s.out);
    samples.push(draw(scene, i, 0));
    for (const c of colorsOf(scene.packets)) colors.add(c);
  }
  const gif = gifEncoder(width, height, buildPalette(samples, [...colors]), GIF.delay);

  const total = scenes.reduce((n, s) => n + s.moving + s.still, 0);
  let made = 0, time = 0;
  const add = async (/** @type {Layers} */ scene, /** @type {number} */ step, /** @type {number} */ delay) => {
    gif.add(draw(scene, step, time), delay);
    time += delay / 100;
    onProgress?.(++made / total);
    await breathe();
  };
  for (const [i, s] of scenes.entries()) {
    for (let f = 0; f < s.moving && s.intro; f++) {
      poseIntro(s.out, { ...s.intro, t: f * GIF.delay * 10 });
      await add(await layers(s.out), i, GIF.delay);
    }
    if (s.intro) poseIntro(s.out, { ...s.intro, t: s.intro.end });
    const landed = await layers(s.out);
    for (let f = 0; f < s.still; f++) await add(landed, i, STEPS.hold);
  }
  return gif.finish();
}

const FONT = '"JetBrains Mono", ui-monospace, Menlo, monospace';

/**
 * Narration of each step (number, tag, title, body, key idea) as strips of the same size.
 * @param {import("../iso/schema.js").Step[]} steps @param {number} w width in SVG units @param {number} scale @param {number} pxW
 */
function captionStrips(steps, w, scale, pxW) {
  const pad = 30, line = 20;
  const probe = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d"));
  const wrap = (/** @type {string} */ str, /** @type {string} */ font) => {
    probe.font = font;
    /** @type {string[]} */ const lines = [];
    let cur = "";
    for (const word of str.split(/\s+/).filter(Boolean)) {
      const longer = cur ? `${cur} ${word}` : word;
      if (cur && probe.measureText(longer).width > w - pad * 2) { lines.push(cur); cur = word; } else cur = longer;
    }
    if (cur) lines.push(cur);
    return lines;
  };
  const small = `700 11px ${FONT}`, title = `800 19px ${FONT}`, body = `400 13px ${FONT}`, idea = `700 13px ${FONT}`;
  const blocks = steps.map((s) => ({
    s,
    title: wrap(s.title, title),
    body: wrap(s.body ?? "", body),
    idea: s.keyIdea ? wrap(`✦ ${s.keyIdea}`, idea) : [],
  }));
  const tall = Math.max(...blocks.map((b) => 46 + b.title.length * 26 + b.body.length * line + (b.idea.length ? 6 + b.idea.length * line : 0) + 14));

  return blocks.map((b, i) => {
    const c = document.createElement("canvas");
    c.width = pxW;
    c.height = Math.round(tall * scale);
    const ctx = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, w + 1, tall + 1);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, w + 1, 2);
    ctx.textBaseline = "middle";
    const put = (/** @type {string} */ str, /** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ font, color = INK) => {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(str, x, y);
      return ctx.measureText(str).width;
    };
    const used = put(`STEP ${i + 1} / ${steps.length}`, pad, 26, small, "#8f877b");
    if (b.s.tag) {
      ctx.font = small;
      const x = pad + used + 12, tw = ctx.measureText(b.s.tag).width + 16;
      ctx.beginPath();
      ctx.roundRect(x, 16, tw, 19, 6);
      ctx.fillStyle = TONES.yellow;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      put(b.s.tag, x + 8, 26, small);
    }
    let y = 56;
    for (const l of b.title) { put(l, pad, y, title); y += 26; }
    for (const l of b.body) { put(l, pad, y, body); y += line; }
    if (b.idea.length) y += 6;
    for (const l of b.idea) { put(l, pad, y, idea, WIRES.green); y += line; }
    return c;
  });
}

/** @typedef {ReturnType<typeof splitAtPackets>["packets"][number]} Packet */
/** @typedef {{below: HTMLCanvasElement, above: HTMLCanvasElement, packets: Packet[], origin: {x: number, y: number}, scale: number}} Layers */

/** Draw under + packets + over. @param {CanvasRenderingContext2D} ctx @param {Layers} o @param {(p: Packet) => number} roundsDone rounds each packet has made */
function paint(ctx, { below, above, packets, origin, scale }, roundsDone) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(below, 0, 0);
  ctx.setTransform(scale, 0, 0, scale, -origin.x * scale, -origin.y * scale);
  for (const p of packets) {
    if (p.hidden) continue;
    const along = roundsDone(p) % 1;
    const { x, y } = p.path.getPointAtLength((p.reverse ? 1 - along : along) * p.length);
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.fill;
    ctx.fill();
    ctx.strokeStyle = p.stroke;
    ctx.lineWidth = p.strokeWidth;
    ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(above, 0, 0);
}

/** A canvas whose pixels are read back every frame. @param {number} width @param {number} height */
function readableCanvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true }));
}

/** Let the page repaint, at most every 100 ms (timers are slow in background tabs). */
let breathed = 0;
async function breathe() {
  if (performance.now() - breathed < 100) return;
  await new Promise((r) => setTimeout(r));
  breathed = performance.now();
}

const serialize = (/** @type {Node} */ n) => new XMLSerializer().serializeToString(n);
/** @param {Packet[]} packets */
const colorsOf = (packets) => packets.flatMap((p) => [p.fill, p.stroke]).map(hexToBGR);

/** Cut an exported SVG into the layers under and over the packets, plus the packets themselves. @param {string} svg */
function splitAtPackets(svg) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  const [x, y] = (root.getAttribute("viewBox") ?? "0 0").split(" ").map(Number);
  const circles = [...doc.querySelectorAll("[data-packet]")];
  const packets = circles.map((c) => {
    const motion = /** @type {Element} */ (c.querySelector("animateMotion"));
    const path = /** @type {SVGPathElement} */ (el("path", { d: motion.getAttribute("path") }));
    const dur = parseFloat(motion.getAttribute("dur") ?? "1");
    return {
      path, dur, length: path.getTotalLength(),
      phase: -parseFloat(motion.getAttribute("begin") ?? "0") / dur,
      hidden: c.getAttribute("visibility") === "hidden", // its wire is still growing
      reverse: motion.getAttribute("keyPoints") === "1;0",
      r: Number(c.getAttribute("r")),
      fill: c.getAttribute("fill") ?? "#ffffff",
      stroke: c.getAttribute("stroke") ?? "#000000",
      strokeWidth: Number(c.getAttribute("stroke-width")),
    };
  });
  const text = () => serialize(doc);
  const packetG = circles[0]?.parentElement;
  if (!packetG) { // nothing moves: everything is "under"
    const under = text();
    for (const n of [...root.children]) n.remove();
    return { under, over: text(), packets, origin: { x, y } };
  }
  const scene = /** @type {Element} */ (packetG.parentElement);
  const cut = [...scene.children].indexOf(packetG);
  const overParts = [...scene.children].slice(cut + 1);
  for (const n of overParts) n.remove();
  packetG.remove();
  const under = text();
  scene.replaceChildren(...overParts);
  for (const n of [...root.children]) if (n !== scene && n.tagName !== "defs") n.remove();
  return { under, over: text(), packets, origin: { x, y } };
}

/** How many times a packet travels its link during one loop. */
const rounds = (/** @type {number} */ loop, /** @type {number} */ dur) => Math.max(1, Math.round(loop / dur));

/** Loop length at which whole rounds change the packets' speeds the least. @param {number[]} durs */
function loopSeconds(durs) {
  let best = GIF.minLoop, least = Infinity;
  for (let t = GIF.minLoop; t <= GIF.maxLoop + 1e-9; t += 0.25) {
    const off = Math.max(0, ...durs.map((d) => Math.abs(Math.log((rounds(t, d) * d) / t))));
    if (off < least - 1e-9) { least = off; best = t; }
  }
  return best;
}

/** "#rrggbb" or "#rgb" → 0xBBGGRR, the pixel order of ImageData. @param {string} hex */
function hexToBGR(hex) {
  const v = parseInt(hex.length === 4 ? hex.replace(/[^#]/g, "$&$&").slice(1) : hex.slice(1), 16);
  return ((v & 255) << 16) | (v & 0xff00) | (v >> 16);
}

/** @param {HTMLCanvasElement} c @param {string} type @param {number} [q] @returns {Promise<Blob>} */
const toBlob = (c, type, q) => new Promise((resolve, reject) =>
  c.toBlob((b) => (b ? resolve(b) : reject(new Error(`could not encode ${type}`))), type, q));

/**
 * Minimal PDF 1.4: one page the size of the image (at 96 dpi → points), the JPG drawn full-page.
 * @param {Uint8Array} jpg @param {number} pxW @param {number} pxH @param {string} title
 */
function jpegToPDF(jpg, pxW, pxH, title) {
  const pt = (px) => +((px / SCALE) * 0.75).toFixed(2); // CSS px → pt
  const W = pt(pxW), H = pt(pxH);
  const enc = new TextEncoder();
  const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  // PDF strings: keep ASCII, escape ( ) \
  const safeTitle = title.replace(/[^\x20-\x7e]/g, "?").replace(/[()\\]/g, "\\$&");
  /** @type {(string | Uint8Array)[][]} objects 1..n, each a list of parts */
  const objs = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`, jpg, "\nendstream"],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [`<< /Title (${safeTitle}) /Producer (Cubeprint) >>`],
  ];
  /** @type {Uint8Array[]} */
  const chunks = [];
  let size = 0;
  const put = (/** @type {string | Uint8Array} */ p) => {
    const b = typeof p === "string" ? enc.encode(p) : p;
    chunks.push(b);
    size += b.length;
  };
  put("%PDF-1.4\n%\xff\xff\n");
  const offsets = objs.map((parts, i) => {
    const at = size;
    put(`${i + 1} 0 obj\n`);
    parts.forEach(put);
    put("\nendobj\n");
    return at;
  });
  const xref = size;
  put(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`);
  for (const o of offsets) put(`${String(o).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}
