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
  // ── Networking icons ──────────────────────────────────────────────────────────
  nat: (g, el) => el("path", { d: "M-9 -4H5M2 -7 5 -4 2 -1M9 4H-5M-2 1-5 4-2 7" }, g),
  arch: (g, el) => el("path", { d: "M-7 9V-2A7 7 0 0 1 7 -2V9M-10 9H10M-3 9V3H3V9" }, g),
  hub: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 3 }, g);
    el("path", { d: "M-2 -2-5 -5M2 -2 5 -5M-2 2-5 5M2 2 5 5" }, g);
    for (const [cx, cy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) el("circle", { cx, cy, r: 2.2 }, g);
  },
  plug: (g, el) => el("path", { d: "M-4 -9V-4M4 -9V-4M-7 -4H7V0A7 7 0 0 1-7 0ZM0 7V10" }, g),
  shield: (g, el) => el("path", { d: "M0 -9 8 -6V0C8 5 4 8 0 9C-4 8-8 5-8 0V-6ZM-3 0-1 3 4 -3" }, g),
  link: (g, el) => el("path", { d: "M-1 -4 2 -7A3.5 3.5 0 0 1 7 -2L4 1M1 4-2 7A3.5 3.5 0 0 1-7 2L-4 -1M-3 3 3 -3" }, g),
  // ── Phones (back view, told apart by the camera layout — no brand logos) ──────
  // iPhone: square camera bump with three lenses in a triangle.
  iphone: (g, el) => {
    el("rect", { x: -7, y: -10, width: 14, height: 20, rx: 3 }, g);
    el("rect", { x: -5.5, y: -8.5, width: 8.5, height: 8.5, rx: 2.2, "stroke-width": 1.3 }, g);
    for (const [cx, cy] of [[-3.3, -6.3], [-3.3, -2.2], [0.8, -4.25]]) el("circle", { cx, cy, r: 1.3, "stroke-width": 1.1 }, g);
  },
  // Android (Samsung-style): three separate lenses in a vertical row, top-left.
  android: (g, el) => {
    el("rect", { x: -7, y: -10, width: 14, height: 20, rx: 2 }, g);
    for (const cy of [-6.5, -2.5, 1.5]) el("circle", { cx: -3, cy, r: 1.6, "stroke-width": 1.1 }, g);
    el("circle", { cx: 1, cy: -6.5, r: 0.5, "stroke-width": 1 }, g);
  },
  // Huawei (Mate-style): big centered camera ring with lenses inside.
  huawei: (g, el) => {
    el("rect", { x: -7, y: -10, width: 14, height: 20, rx: 2.5 }, g);
    el("circle", { cx: 0, cy: -3.5, r: 5, "stroke-width": 1.4 }, g);
    for (const [cx, cy] of [[-2, -5.5], [2, -5.5], [-2, -1.5], [2, -1.5]]) el("circle", { cx, cy, r: 1, "stroke-width": 1 }, g);
  },
  // ── Slack-style collaboration icons ──────────────────────────────────────────
  channel: (g, el) => el("path", { d: "M-2 -9-5 9M5 -9 2 9M-8 -3H9M-9 3H8" }, g),
  message: (g, el) => {
    el("path", { d: "M-7 -8H7A2 2 0 0 1 9 -6V3A2 2 0 0 1 7 5H-1L-6 9V5H-7A2 2 0 0 1-9 3V-6A2 2 0 0 1-7 -8Z" }, g);
    el("path", { d: "M-5 -3H5M-5 1H2" }, g);
  },
  thread: (g, el) => {
    el("path", { d: "M-9 -9H3V-2H-4L-7 1V-2H-9Z" }, g);
    el("path", { d: "M-1 2H9V8H6L3 10V8H-1Z" }, g);
    el("path", { d: "M-7 3V5H-3" }, g);
  },
  dm: (g, el) => {
    el("circle", { cx: -4, cy: -2, r: 3 }, g);
    el("path", { d: "M-9 8A5 5 0 0 1 1 8" }, g);
    el("path", { d: "M1 -9H9V-3H6L3 0V-3H1Z" }, g);
  },
  mention: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 3.5 }, g);
    el("path", { d: "M3.5 -3.5V1.5A2.5 2.5 0 0 0 8.5 1.5V0A8.5 8.5 0 1 0 5 7" }, g);
  },
  bot: (g, el) => {
    el("rect", { x: -8, y: -4, width: 16, height: 12, rx: 3 }, g);
    el("path", { d: "M0 -4V-7M-3 4H3" }, g);
    el("circle", { cx: 0, cy: -8.5, r: 1.5 }, g);
    el("circle", { cx: -3.5, cy: 0.5, r: 1.3 }, g);
    el("circle", { cx: 3.5, cy: 0.5, r: 1.3 }, g);
  },
  app: (g, el) => {
    for (const [x, y] of [[-9, -9], [1, -9], [-9, 1], [1, 1]]) el("rect", { x, y, width: 8, height: 8, rx: 2 }, g);
  },
  webhook: (g, el) => {
    el("path", { d: "M3 -6A4 4 0 1 0-3 -2L-6 4" }, g);
    el("path", { d: "M-6 7H4A4 4 0 1 0 2 0" }, g);
    el("circle", { cx: -6, cy: 7, r: 2 }, g);
  },
  slash: (g, el) => {
    el("rect", { x: -9, y: -9, width: 18, height: 18, rx: 3 }, g);
    el("path", { d: "M3 -5-3 5" }, g);
  },
  workflow: (g, el) => {
    el("rect", { x: -10, y: -8, width: 6, height: 6, rx: 1.5 }, g);
    el("rect", { x: 4, y: -8, width: 6, height: 6, rx: 1.5 }, g);
    el("rect", { x: -3, y: 3, width: 6, height: 6, rx: 1.5 }, g);
    el("path", { d: "M-4 -5H4M7 -2V6H3" }, g);
  },
  reaction: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 8.5 }, g);
    el("path", { d: "M-3 -2.5V-2M3 -2.5V-2M-4 2A4.5 4.5 0 0 0 4 2" }, g);
  },
  huddle: (g, el) => {
    el("path", { d: "M-8 4V0A8 8 0 0 1 8 0V4" }, g);
    el("rect", { x: -9.5, y: 2, width: 4, height: 7, rx: 1.5 }, g);
    el("rect", { x: 5.5, y: 2, width: 4, height: 7, rx: 1.5 }, g);
  },
  key: (g, el) => {
    el("circle", { cx: -4.5, cy: 0, r: 4.5 }, g);
    el("path", { d: "M0 0H9M6 0V4M9 0V3" }, g);
  },
  workspace: (g, el) => el("path", { d: "M-7 9V-8H2V9M2 -2H8V9M-10 9H10M-4 -4H-1M-4 0H-1M-4 4H-1" }, g),
  user: (g, el) => {
    el("circle", { cx: 0, cy: -4, r: 4 }, g);
    el("path", { d: "M-7 8A7 7 0 0 1 7 8" }, g);
  },

  // ── AWS extras ───────────────────────────────────────────────────────────────
  // fan-out: one source, three subscribers (SNS)
  fanout: (g, el) => {
    el("circle", { cx: -7, cy: 0, r: 2.6 }, g);
    el("path", { d: "M-4.5 -1 6 -7M-4.5 0H6M-4.5 1 6 7M3 -8.5 6 -7 4.5 -4M3 -2 6 0 3 2M4.5 4 6 7 3 8.5" }, g);
  },
  // container: three stacked boxes (ECS / Fargate)
  container: (g, el) => {
    el("rect", { x: -9, y: 1, width: 8, height: 7, rx: 1 }, g);
    el("rect", { x: 1, y: 1, width: 8, height: 7, rx: 1 }, g);
    el("rect", { x: -4, y: -8, width: 8, height: 7, rx: 1 }, g);
    el("path", { d: "M-6 1V4M6 1V4M0 -8V-5" }, g);
  },
  // event bus: a rail with producers above and consumers below (EventBridge)
  bus: (g, el) => {
    el("path", { d: "M-10 0H10M-6 -8V0M0 -8V0M6 0V8M-2 0V8" }, g);
    for (const [cx, cy] of [[-6, -8], [0, -8], [6, 8], [-2, 8]]) el("circle", { cx, cy, r: 1.8 }, g);
  },

  // ── Atlassian-style (generic, no logos) ──────────────────────────────────────
  // ticket with a check (issue tracker)
  ticket: (g, el) => {
    el("path", { d: "M-9 -7H9V-3A3 3 0 0 0 9 3V7H-9V3A3 3 0 0 0 -9 -3Z" }, g);
    el("path", { d: "M-4 0-1 3 4 -3" }, g);
  },
  // clipboard with check rows (test management)
  test: (g, el) => {
    el("rect", { x: -7, y: -7, width: 14, height: 16, rx: 1.5 }, g);
    el("rect", { x: -3, y: -9, width: 6, height: 3.5, rx: 1 }, g);
    el("path", { d: "M-4.5 -1-3 0.5-0.5 -2M1 -1H4.5M-4.5 4.5-3 6-0.5 3.5M1 4.5H4.5" }, g);
  },
  // page with text lines (wiki)
  page: (g, el) => el("path", { d: "M-7 -9H3L7 -5V9H-7ZM3 -9V-5H7M-4 -3H2M-4 1H4M-4 5H4" }, g),
  // git branch (repository)
  branch: (g, el) => {
    for (const [cx, cy] of [[-5, -7], [-5, 7], [5, -3]]) el("circle", { cx, cy, r: 2.4 }, g);
    el("path", { d: "M-5 -4.6V4.6M5 -0.6Q5 3 -3 5" }, g);
  },

  // ── Network extras ───────────────────────────────────────────────────────────
  // name tree: root zone → two child records (DNS)
  dns: (g, el) => {
    el("rect", { x: -3.5, y: -10, width: 7, height: 5, rx: 1 }, g);
    el("rect", { x: -10, y: 4, width: 7, height: 5, rx: 1 }, g);
    el("rect", { x: 3, y: 4, width: 7, height: 5, rx: 1 }, g);
    el("path", { d: "M0 -5V-1M-6.5 4V-1H6.5V4" }, g);
  },
  // brick wall (firewall / WAF)
  wall: (g, el) => {
    el("rect", { x: -9, y: -8, width: 18, height: 16, rx: 1 }, g);
    el("path", { d: "M-9 -2.7H9M-9 2.7H9M-2 -8V-2.7M4 -2.7V2.7M-5 2.7V8M3 2.7V8M-6 -2.7V2.7" }, g);
  },

  // ── Observability ────────────────────────────────────────────────────────────
  // line chart on axes (metrics)
  chart: (g, el) => el("path", { d: "M-9 -9V9H9M-6 4-2 -1 2 2 8 -6" }, g),
  // log lines with timestamps (logging)
  logs: (g, el) => {
    el("rect", { x: -9, y: -9, width: 18, height: 18, rx: 2 }, g);
    el("path", { d: "M-6 -4H-4M-1 -4H6M-6 0H-4M-1 0H4M-6 4H-4M-1 4H6" }, g);
  },
  // span waterfall (distributed tracing)
  trace: (g, el) => {
    el("path", { d: "M-9 -9V9" }, g);
    el("rect", { x: -7, y: -8, width: 16, height: 3.5, rx: 1 }, g);
    el("rect", { x: -4, y: -2.5, width: 8, height: 3.5, rx: 1 }, g);
    el("rect", { x: 0, y: 3, width: 7, height: 3.5, rx: 1 }, g);
  },
  // siren light (alerting / on-call)
  siren: (g, el) => {
    el("path", { d: "M-6 5V-1A6 6 0 0 1 6 -1V5Z" }, g);
    el("path", { d: "M-9 5H9V8H-9ZM0 -10V-8M-8 -6-6.5 -4.5M8 -6 6.5 -4.5M0 -2V2" }, g);
  },

  // ── External services ────────────────────────────────────────────────────────
  cloud: (g, el) => el("path", { d: "M-5 7H6A4.5 4.5 0 0 0 6.5 -2A6 6 0 0 0-5 -3A5 5 0 0 0-5 7Z" }, g),
  card: (g, el) => {
    el("rect", { x: -10, y: -7, width: 20, height: 14, rx: 2 }, g);
    el("path", { d: "M-10 -3H10M-7 3H-2" }, g);
  },
  mail: (g, el) => {
    el("rect", { x: -10, y: -7, width: 20, height: 14, rx: 2 }, g);
    el("path", { d: "M-9 -6 0 1 9 -6" }, g);
  },

  // ── AI / LLM ─────────────────────────────────────────────────────────────────
  // four-point spark (LLM / model)
  spark: (g, el) => {
    el("path", { d: "M-2 -9Q-1 -2-8 -1Q-1 0-2 8Q0 1 6 -1Q0 -2-2 -9Z" }, g);
    el("path", { d: "M6 -9V-5M4 -7H8" }, g);
  },
  // spark inside a loop arrow (agent: plan → act → observe)
  agent: (g, el) => {
    el("path", { d: "M7 -5A8.5 8.5 0 1 0 8.5 2M7 -5V-9M7 -5H3" }, g);
    el("path", { d: "M0 -5Q0.5 -0.5-4 0Q0.5 0.5 0 5Q0.5 0.5 4 0Q0.5 -0.5 0 -5Z" }, g);
  },
  // text → vector of numbers (embedding)
  embed: (g, el) => {
    el("path", { d: "M-10 -6H-3M-6.5 -6V3M-1 -1H3M1 -3 3 -1 1 1" }, g);
    el("path", { d: "M5 -8H9V8H5" }, g);
    for (const cy of [-4, 0, 4]) el("circle", { cx: 7, cy, r: 0.8 }, g);
  },
  // points in 3 axes (vector space)
  vector: (g, el) => {
    el("path", { d: "M-7 6V-9M-7 6H9M-7 6-10 9" }, g);
    for (const [cx, cy] of [[-2, -4], [1, -1], [4, -5], [5, 1]]) el("circle", { cx, cy, r: 1.6 }, g);
  },
  // shield with a stop bar (guardrails / safety filter)
  guard: (g, el) => el("path", { d: "M0 -9 8 -6V0C8 5 4 8 0 9C-4 8-8 5-8 0V-6ZM-4 0H4" }, g),
  // wrench (tool / MCP server)
  tool: (g, el) => el("path", { d: "M3 -9A5 5 0 0 0-2 -2L-9 5A2 2 0 0 0-6 8L1 1A5 5 0 0 0 8 -4L5 -1 2 -2 1 -5Z" }, g),

  // ── Compute / clients extras ─────────────────────────────────────────────────
  // microchip (IoT device)
  chip: (g, el) => {
    el("rect", { x: -6, y: -6, width: 12, height: 12, rx: 1.5 }, g);
    el("rect", { x: -2.5, y: -2.5, width: 5, height: 5 }, g);
    el("path", { d: "M-3 -6V-9M3 -6V-9M-3 6V9M3 6V9M-6 -3H-9M-6 3H-9M6 -3H9M6 3H9" }, g);
  },
  // clock (scheduler / cron)
  clock: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 8.5 }, g);
    el("path", { d: "M0 -5V0L4 3" }, g);
  },
  // window with a stacked layer behind it (virtual machine)
  vm: (g, el) => {
    el("rect", { x: -9, y: -6, width: 15, height: 13, rx: 1.5 }, g);
    el("path", { d: "M-6 -6V-9H9V4H6M-9 -2H6" }, g);
  },

  // ── Network extras (2) ───────────────────────────────────────────────────────
  // speed gauge (rate limiter / throttling)
  gauge: (g, el) => el("path", { d: "M-9 5A9 9 0 1 1 9 5M0 3 5 -5M-6 1H-4M6 1H4M0 -6V-4" }, g),
  // client → proxy box → backends (reverse proxy)
  proxy: (g, el) => {
    el("rect", { x: -3, y: -4, width: 6, height: 8, rx: 1 }, g);
    el("path", { d: "M-10 0H-3M3 -2 9 -7M3 0H9M3 2 9 7" }, g);
  },
  // nodes all linked to each other (service mesh)
  mesh: (g, el) => {
    const P = [[0, -8], [7.5, -2.5], [4.5, 7], [-4.5, 7], [-7.5, -2.5]];
    el("path", { d: P.map((a, i) => P.slice(i + 1).map((b) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`).join("")).join("") }, g);
    for (const [cx, cy] of P) el("circle", { cx, cy, r: 2, fill: "#fff" }, g);
  },

  // ── Data extras ──────────────────────────────────────────────────────────────
  // key → value pair (key-value store)
  kv: (g, el) => {
    el("circle", { cx: -6, cy: 0, r: 3 }, g);
    el("path", { d: "M-3 0H0M-1 -2 1 0-1 2" }, g);
    el("rect", { x: 2, y: -4, width: 8, height: 8, rx: 1 }, g);
  },
  // building with roof and shelves (data warehouse)
  warehouse: (g, el) => el("path", { d: "M-9 9V-3L0 -9 9 -3V9ZM-5 9V1H5V9M-5 5H5" }, g),
  // waves in a basin (data lake)
  lake: (g, el) => el("path", { d: "M-9 -4C-6 -7-3 -1 0 -4S6 -7 9 -4M-9 1C-6 -2-3 4 0 1S6 -2 9 1M-8 6H8" }, g),
  // nodes joined by edges (graph database)
  graph: (g, el) => {
    el("path", { d: "M-6 -5 5 -6M-6 -5-3 6M5 -6-3 6M5 -6 7 4M-3 6 7 4" }, g);
    for (const [cx, cy] of [[-6, -5], [5, -6], [-3, 6], [7, 4]]) el("circle", { cx, cy, r: 2.2, fill: "#fff" }, g);
  },
  // extract → transform → load (ETL pipeline)
  pipeline: (g, el) => {
    for (const x of [-10, -2.5, 5]) el("rect", { x, y: -3, width: 5, height: 6, rx: 1 }, g);
    el("path", { d: "M-5 0H-2.5M2.5 0H5" }, g);
  },

  // ── Security ─────────────────────────────────────────────────────────────────
  // safe with a dial (secrets vault)
  vault: (g, el) => {
    el("rect", { x: -9, y: -8, width: 18, height: 16, rx: 2 }, g);
    el("circle", { cx: 0, cy: 0, r: 4 }, g);
    el("path", { d: "M0 -4V-2M4 0H2M-6 8V10M6 8V10" }, g);
  },
  // ID badge (identity provider / SSO)
  idcard: (g, el) => {
    el("rect", { x: -10, y: -7, width: 20, height: 14, rx: 2 }, g);
    el("circle", { cx: -4, cy: -1, r: 2.5 }, g);
    el("path", { d: "M-8 5A4 3 0 0 1 0 5M2 -2H7M2 2H6" }, g);
  },
  // ── DevOps ───────────────────────────────────────────────────────────────────
  // infinity loop (CI/CD)
  cicd: (g, el) => el("path", { d: "M0 0C-3 -5-9 -5-9 0S-3 5 0 0 9 -5 9 0 3 5 0 0Z" }, g),

  // ── AWS extras (2) ───────────────────────────────────────────────────────────
  // ship's wheel (Kubernetes / EKS)
  k8s: (g, el) => {
    el("circle", { cx: 0, cy: 0, r: 6.5 }, g);
    el("circle", { cx: 0, cy: 0, r: 2 }, g);
    const s = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      return `M${(2 * Math.cos(a)).toFixed(1)} ${(2 * Math.sin(a)).toFixed(1)}L${(9.5 * Math.cos(a)).toFixed(1)} ${(9.5 * Math.sin(a)).toFixed(1)}`;
    }).join("");
    el("path", { d: s }, g);
  },
  // table with a magnifier (serverless SQL query — Athena)
  query: (g, el) => {
    el("path", { d: "M-9 -8H6V-1M-9 -8V6H0M-9 -3H6M-4 -8V6" }, g);
    el("circle", { cx: 4, cy: 4, r: 3.5 }, g);
    el("path", { d: "M6.5 6.5 9 9" }, g);
  },
  // partitioned log with offsets (Kafka topic — MSK)
  topic: (g, el) => {
    el("rect", { x: -9, y: -8, width: 18, height: 4.5, rx: 1 }, g);
    el("rect", { x: -9, y: -2.25, width: 14, height: 4.5, rx: 1 }, g);
    el("rect", { x: -9, y: 3.5, width: 16, height: 4.5, rx: 1 }, g);
    el("path", { d: "M-4 -8V-3.5M1 -8V-3.5M-4 -2.25V2.25M0 3.5V8" }, g);
  },
  // small neural net (ML platform — SageMaker)
  nn: (g, el) => {
    const L = [[-8, [-5, 5]], [0, [-8, 0, 8]], [8, [-4, 4]]];
    let d = "";
    for (let i = 0; i < 2; i++) for (const a of L[i][1]) for (const b of L[i + 1][1]) d += `M${L[i][0]} ${a}L${L[i + 1][0]} ${b}`;
    el("path", { d, "stroke-width": 1 }, g);
    for (const [x, ys] of L) for (const y of ys) el("circle", { cx: x, cy: y, r: 2, fill: "#fff" }, g);
  },

  // ── files a service runs ─────────────────────────────────────────────────────
  // lidded jar (Java archive)
  jar: (g, el) => {
    el("rect", { x: -5.5, y: -9, width: 11, height: 3.5, rx: 1 }, g);
    el("path", { d: "M-4.5 -5.5C-7.5 -4-7.5 -2.5-7.5 -1V6.5A2.5 2.5 0 0 0-5 9H5A2.5 2.5 0 0 0 7.5 6.5V-1C7.5 -2.5 7.5 -4 4.5 -5.5M-7.5 0H7.5M-7.5 5H7.5" }, g);
  },
  // file with a small snake
  pyfile: (g, el) => {
    el("path", { d: "M-7 -10H3L7 -6V10H-7ZM3 -10V-6H7" }, g);
    el("path", { d: "M3 -2H-1.5A1.75 1.75 0 0 0-1.5 1.5H1.5A1.75 1.75 0 0 1 1.5 5H-3" }, g);
  },
  // prompt in a window
  terminal: (g, el) => {
    el("rect", { x: -9, y: -7.5, width: 18, height: 15, rx: 2 }, g);
    el("path", { d: "M-5 -3-1.5 0-5 3M1 3.5H5.5" }, g);
  },

  // ── programming languages (metaphors and lettermarks, no logos) ──────────────
  snake: (g, el) => {
    el("path", { d: "M8 -5.5C8 -9 2 -9 -2 -8S-8 -4.5-4.5 -2.5 6 -1 6 3-1 7.5-8 7" }, g);
    el("circle", { cx: 5, cy: -5.8, r: 0.6, fill: "#232323" }, g);
    el("path", { d: "M8 -5.5 10 -4" }, g);
  },
  coffee: (g, el) => {
    el("path", { d: "M-8 -2H5V3A5 5 0 0 1 0 8H-3A5 5 0 0 1-8 3ZM5 -0.5H6.5A2.5 2.5 0 0 1 6.5 4.5H4.8M-4.5 -5C-6 -6.5-3 -7.5-4.5 -9.5M0.5 -5C-1 -6.5 2 -7.5 0.5 -9.5" }, g);
  },
  gem: (g, el) => el("path", { d: "M-5 -7H5L9 -2 0 8-9 -2ZM-9 -2H9M-5 -7-3 -2 0 8 3 -2 5 -7M-3 -2 0 -7 3 -2" }, g),
  "lang-js": lettermark("JS"),
  "lang-ts": lettermark("TS"),
  "lang-go": lettermark("Go"),
  "lang-rs": lettermark("Rs"),
  "lang-c": lettermark("C"),
  "lang-cpp": lettermark("C++"),
  "lang-cs": lettermark("C#"),
  "lang-kt": lettermark("Kt"),
  "lang-swift": lettermark("Sw"),
  "lang-php": lettermark("php"),
  "lang-dart": lettermark("Da"),
};

/** Bold letters as an icon. @param {string} str */
function lettermark(str) {
  return (g, el) => {
    el("text", {
      x: 0, y: 0.5, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#232323", stroke: "none",
      "font-size": str.length > 2 ? 12 : 15, "font-weight": 800, "font-family": '"JetBrains Mono", ui-monospace, Menlo, monospace',
    }, g).textContent = str;
  };
}
