// @ts-check
// Line icons drawn on block tops. Each icon draws inside a ~20x20 box centered on (0,0).
// To add an icon: add a key here; `el(tag, attrs, parent)` creates SVG elements.
// Stroke/fill are inherited (ink outline, no fill).

/** @typedef {(g: SVGGElement, el: (tag: string, attrs?: Record<string, any>, parent?: Element) => SVGElement) => void} IconDraw */

/** @type {Record<string, IconDraw>} */
export const ICONS = {
  server: (g, el) => {
    el("rect", { x: -9, y: -9, width: 18, height: 7, rx: 2 }, g);
    el("rect", { x: -9, y: 1, width: 18, height: 7, rx: 2 }, g);
  },
  gateway: (g, el) => {
    el("rect", { x: -3, y: -10, width: 6, height: 5, rx: 1 }, g);
    el("rect", { x: -10, y: 4, width: 6, height: 5, rx: 1 }, g);
    el("rect", { x: 4, y: 4, width: 6, height: 5, rx: 1 }, g);
    el("path", { d: "M0 -5V0M-7 4V0H7V4" }, g);
  },
  bell: (g, el) => {
    el("path", { d: "M-7 4H7L5 1V-3A5 5 0 0 0-5-3V1Z" }, g);
    el("path", { d: "M-2 7H2" }, g);
  },
  sign: (g, el) => el("path", { d: "M0 -10V10M-8 -6H6L9 -3 6 0H-8Z" }, g),
  db: (g, el) => {
    el("ellipse", { cx: 0, cy: -5, rx: 7, ry: 3 }, g);
    el("path", { d: "M-7 -5V5A7 3 0 0 0 7 5V-5M-7 0A7 3 0 0 0 7 0" }, g);
  },
  bolt: (g, el) => el("path", { d: "M2 -10-6 2H0L-2 10 6-2H0Z" }, g),
  queue: (g, el) => {
    for (const x of [-10, -3, 4]) el("rect", { x, y: -6, width: 6, height: 12, rx: 1 }, g);
  },
  lb: (g, el) => el("path", { d: "M-9 0H-2M-2 0 7-7M-2 0 7 0M-2 0 7 7" }, g),
  search: (g, el) => {
    el("circle", { cx: -2, cy: -2, r: 6 }, g);
    el("path", { d: "M3 3 9 9" }, g);
  },
  lambda: (g, el) => el("path", { d: "M-7 -9H-3L6 9M1 -1-6 9" }, g),
  cog: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 4 }, g);
    el("path", { d: "M0 -9V-6M0 6V9M-9 0H-6M6 0H9M-6.4 -6.4-4.2 -4.2M4.2 4.2 6.4 6.4M-6.4 6.4-4.2 4.2M4.2 -4.2 6.4 -6.4" }, g);
  },
  globe: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 8 }, g);
    el("path", { d: "M-8 0H8M0 -8C-4 -4-4 4 0 8M0 -8C4 -4 4 4 0 8" }, g);
  },
  file: (g, el) => el("path", { d: "M-6 -9H3L7 -5V9H-6ZM3 -9V-5H7" }, g),
  lock: (g, el) => {
    el("rect", { x: -7, y: -2, width: 14, height: 10, rx: 2 }, g);
    el("path", { d: "M-4 -2V-5A4 4 0 0 1 4 -5V-2" }, g);
  },
  stream: (g, el) => el("path", { d: "M-9 -5C-5 -9-1 -1 3 -5S9 -5 9 -5M-9 1C-5 -3-1 5 3 1S9 1 9 1M-9 7C-5 3-1 11 3 7" }, g),
  bucket: (g, el) => {
    el("ellipse", { cx: 0, cy: -6, rx: 8, ry: 3 }, g);
    el("path", { d: "M-8 -6 -6 7Q0 10 6 7L8 -6" }, g);
  },
  user: (g, el) => {
    el("circle", { cx: 0, cy: -4, r: 4 }, g);
    el("path", { d: "M-7 8A7 7 0 0 1 7 8" }, g);
  },
};
