// @ts-check
// Animations of a page, drawn frame by frame on a canvas, and the files made from them.
//   loopMovie   the packets moving along the links, a seamless loop
//   stepsMovie  the page's steps as Present mode plays them, with the narration under the diagram
//   toGIF / toMP4  play a movie into a file (encoders: gif.js, and the browser's WebCodecs + mp4.js)
import { el } from "../iso/primitives.js";
import { INK, TONES, WIRES } from "../iso/tokens.js";
import { visibleAt } from "../iso/schema.js";
import { buildPalette, gifEncoder } from "./gif.js";
import { muxMP4 } from "./mp4.js";
import { page } from "./store.js";
import { exportScene } from "./canvas.js";
import { planIntro, poseIntro } from "./intro.js";

/** Longest side of the diagram, in px. */
export const SIZES = { small: 960, medium: 1600, high: 2560 };
/** Pixels per SVG unit for still images (2 = crisp on retina screens and in print). */
export const SCALE = 2;
const MAX_SCALE = 3; // tiny diagrams are not blown up further than this
const LOOP = { min: 3, max: 6 }; // s
const STAY = { min: 4, max: 9, charsPerSecond: 25 }; // s a step stays once its blocks have landed
const GIF_TIMES = { moving: 0.05, still: 0.08 }; // fewer frames while only packets move: smaller file
const VIDEO = { fps: 30, bitsPerPixel: 0.05, keyEvery: 60, minSeconds: 10 };
const PAPER = "#faf6ee";

/**
 * @typedef {object} Movie
 * @property {HTMLCanvasElement} canvas  where the frames are drawn
 * @property {number} frames  how many there are
 * @property {(shot: () => void) => Promise<string[]>} preview  draws typical frames, calling `shot` after each; returns colors that must stay exact
 * @property {(shot: (seconds: number) => Promise<void>) => Promise<void>} play  draws every frame, calling `shot` with how long it stays
 */
/** @typedef {{size: keyof SIZES, video?: boolean}} MovieOptions */

const timesOf = (/** @type {MovieOptions} */ o) => (o.video ? { moving: 1 / VIDEO.fps, still: 1 / VIDEO.fps } : GIF_TIMES);
const scaleOf = (/** @type {MovieOptions} */ o, /** @type {number} */ w, /** @type {number} */ h) => Math.min(MAX_SCALE, SIZES[o.size] / Math.max(w, h));

// ------------------------------------------------------------------ files
/** @param {Movie} movie @param {(share: number) => void} [onProgress] @returns {Promise<Blob>} */
export async function toGIF(movie, onProgress) {
  const { width, height } = movie.canvas;
  const ctx = /** @type {CanvasRenderingContext2D} */ (movie.canvas.getContext("2d"));
  const pixels = () => new Uint32Array(ctx.getImageData(0, 0, width, height).data.buffer);
  /** @type {Uint32Array[]} */ const samples = [];
  const colors = await movie.preview(() => samples.push(pixels()));
  const gif = gifEncoder(width, height, buildPalette(samples, [...new Set(colors)].map(hexToBGR)), 5);
  let made = 0;
  await movie.play(async (seconds) => {
    gif.add(pixels(), Math.round(seconds * 100));
    onProgress?.(++made / movie.frames);
    await breathe();
  });
  return gif.finish();
}

/** Best first. H.264 plays everywhere; VP9 is for browsers that cannot encode it. */
const CODECS = ["avc1.640033", "avc1.4d0033", "avc1.42e033", "vp09.00.51.08"];

/** @param {Movie} movie made with `video: true` @param {(share: number) => void} [onProgress] @returns {Promise<Blob>} */
export async function toMP4(movie, onProgress) {
  const { width, height } = movie.canvas;
  const { fps } = VIDEO;
  /** @type {VideoEncoderConfig | undefined} */ let setup;
  for (const codec of typeof VideoEncoder === "undefined" ? [] : CODECS) {
    const c = /** @type {VideoEncoderConfig} */ ({ codec, width, height, framerate: fps, bitrate: Math.round(width * height * fps * VIDEO.bitsPerPixel), ...(codec.startsWith("avc") ? { avc: { format: "avc" } } : {}) });
    if ((await VideoEncoder.isConfigSupported(c).catch(() => null))?.supported) { setup = c; break; }
  }
  if (!setup) throw new Error("this browser cannot make videos. Use a recent Chrome, Edge or Safari, or export a GIF.");

  /** @type {import("./mp4.js").Sample[]} */ const samples = [];
  /** @type {VideoDecoderConfig | undefined} */ let config;
  /** @type {Error | undefined} */ let failed;
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({ data, key: chunk.type === "key", time: chunk.timestamp });
      config ??= meta?.decoderConfig;
    },
    error(err) { failed = err; },
  });
  try {
    encoder.configure(setup);
    let made = 0;
    await movie.play(async () => {
      while (encoder.encodeQueueSize > 6 && !failed) await new Promise((r) => setTimeout(r, 4)); // do not pile up frames in memory
      if (failed) throw failed;
      const frame = new VideoFrame(movie.canvas, { timestamp: Math.round((made * 1e6) / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: made % VIDEO.keyEvery === 0 });
      frame.close();
      onProgress?.(++made / movie.frames);
      await breathe();
    });
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  if (!config) throw new Error("the browser returned no video");
  return muxMP4({ width, height, fps, samples, config });
}

// ------------------------------------------------------------------ movies
/**
 * The packets of an exported page, moving. The page is rasterized once, as two layers: what is under
 * the packets (floor, regions, links) and what is over them (blocks, labels).
 * A GIF is one loop (a single still frame when nothing moves); a video repeats it for a few seconds.
 * @param {string} svg @param {MovieOptions} o @returns {Promise<Movie>}
 */
export async function loopMovie(svg, o) {
  const { w, h } = sizeOf(svg);
  const scale = scaleOf(o, w, h);
  const { under, over, packets, origin } = splitAtPackets(svg);
  const below = await rasterize(under, { scale });
  const above = await rasterize(over, { scale, paper: false });
  const ctx = movieCanvas(below.width, below.height, o);

  const { moving } = timesOf(o);
  const loop = loopSeconds(packets.map((p) => p.dur));
  const once = packets.length || o.video ? Math.round(loop / moving) : 1;
  const frames = once * (o.video ? Math.ceil(VIDEO.minSeconds / loop) : 1);
  // whole rounds per loop → no jump when it restarts
  const draw = (/** @type {number} */ i) => paint(ctx, { below, above, packets, origin, scale }, (p) => p.phase + (i / once) * rounds(loop, p.dur));

  return {
    canvas: ctx.canvas,
    frames,
    async preview(shot) {
      for (const i of new Set([0, 0.25, 0.5, 0.75].map((k) => Math.floor(k * once)))) { draw(i); shot(); }
      return colorsOf(packets);
    },
    async play(shot) {
      for (let i = 0; i < frames; i++) { draw(i); await shot(moving); }
    },
  };
}

/**
 * The current page's steps, as Present mode plays them: new blocks drop in, new wires grow,
 * then the step stays long enough to read its narration.
 * @param {{grid: boolean} & MovieOptions} o @returns {Promise<Movie>}
 */
export async function stepsMovie(o) {
  const p = structuredClone(page());
  const steps = p.steps ?? [];
  if (!steps.length) throw new Error("this page has no steps");
  const { moving, still } = timesOf(o);
  // draw every step now: the user may edit or switch pages while the file is being made
  const { grid } = o;
  const { area } = exportScene({ grid });
  const scenes = steps.map((s, i) => {
    const intro = planIntro(p, i, i ? visibleAt(p, i - 1) : new Set());
    const chars = [s.title, s.body, s.keyIdea].join(" ").length;
    const stay = Math.min(STAY.max, Math.max(STAY.min, chars / STAY.charsPerSecond));
    return { out: exportScene({ grid, step: i, area }).out, intro, moving: Math.ceil((intro?.end ?? 0) / (moving * 1000)), still: Math.ceil(stay / still) };
  });

  const { w, h } = sizeOf(serialize(scenes[0].out));
  const scale = scaleOf(o, w, h);
  const width = Math.round(w * scale), top = Math.round(h * scale);
  const captions = captionStrips(steps, w, scale, width);
  const ctx = movieCanvas(width, top + captions[0].height, o);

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
  /** Draw a scene, `time` seconds into the movie. */
  const draw = (/** @type {Layers} */ scene, /** @type {number} */ step, /** @type {number} */ time) => {
    paint(ctx, scene, (q) => q.phase + time / q.dur);
    ctx.drawImage(captions[step], 0, top);
  };

  return {
    canvas: ctx.canvas,
    frames: scenes.reduce((n, s) => n + s.moving + s.still, 0),
    async preview(shot) { // before play(): every scene is still as drawn, not posed
      /** @type {string[]} */ const colors = [];
      for (const [i, s] of scenes.entries()) {
        const scene = await layers(s.out);
        draw(scene, i, 0);
        shot();
        colors.push(...colorsOf(scene.packets));
      }
      return colors;
    },
    async play(shot) {
      let time = 0;
      const add = async (/** @type {Layers} */ scene, /** @type {number} */ step, /** @type {number} */ seconds) => {
        draw(scene, step, time);
        time += seconds;
        await shot(seconds);
      };
      for (const [i, s] of scenes.entries()) {
        for (let f = 0; f < s.moving && s.intro; f++) {
          poseIntro(s.out, { ...s.intro, t: f * moving * 1000 });
          await add(await layers(s.out), i, moving);
        }
        if (s.intro) poseIntro(s.out, { ...s.intro, t: s.intro.end });
        const landed = await layers(s.out);
        for (let f = 0; f < s.still; f++) await add(landed, i, still);
      }
    },
  };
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

/**
 * Video sizes must be even, so a video may lose the last row or column.
 * @param {number} width @param {number} height @param {MovieOptions} o
 */
function movieCanvas(width, height, o) {
  const c = document.createElement("canvas");
  c.width = o.video ? width & ~1 : width;
  c.height = o.video ? height & ~1 : height;
  // GIF frames are read back pixel by pixel; video frames stay on the GPU when there is one
  return /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: !o.video }));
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
const colorsOf = (packets) => packets.flatMap((p) => [p.fill, p.stroke]);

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
export function rasterize(svg, { scale = SCALE, paper = true } = {}) {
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
  let best = LOOP.min, least = Infinity;
  for (let t = LOOP.min; t <= LOOP.max + 1e-9; t += 0.25) {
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
