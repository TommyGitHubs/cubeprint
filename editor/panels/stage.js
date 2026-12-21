// @ts-check
// Everything around the canvas: KPI cards, tool bar, legend, zoom, page tabs.
import { h, render } from "../dom.js";
import { FLOWS } from "../../iso/tokens.js";
import { state, page, emit, mutate, setPage } from "../store.js";
import { fit, zoomBy, renderCanvas } from "../canvas.js";
import { replayIntro } from "../intro.js";

const TOOLS = [
  ["select", "➚", "Select / move  V"],
  ["hand", "✋", "Pan  H (or hold Space)"],
  null,
  ["connect", "⤳", "Connect two blocks  C (Shift = chain)"],
  ["region", "▱", "Region  R (drag on the grid)"],
  ["text", "T", "Label pill  T"],
];

/** KPI cards + replay / pause. @param {HTMLElement} root */
export function renderStageTop(root) {
  const p = page();
  render(root,
    (p.kpis ?? []).map((k) => h("div", { class: "kpi", style: k.tone ? { borderLeftColor: `var(--${k.tone === "plain" ? "soft" : k.tone})` } : null }, h("small", null, k.label), h("b", null, k.value))),
    h("div", { class: "right" },
      h("button", { class: "btn", title: "Play this step's entrance and the packets again", onclick: () => {
        /** @type {SVGSVGElement} */ (document.getElementById("canvas")).setCurrentTime(0);
        replayIntro();
        emit();
      } }, "⟲ Replay"),
      h("button", { class: "btn", onclick: () => { state.paused = !state.paused; emit(); } }, state.paused ? "▶ Play" : "❚❚ Pause")),
  );
}

/** @param {HTMLElement} root */
export function renderToolbar(root) {
  // only touch the classes owned here; layout.js keeps lib-/side-collapsed on <body> too
  const cl = document.body.classList;
  for (const c of [...cl]) if (c.startsWith("tool-")) cl.remove(c);
  cl.add(`tool-${state.tool}`);
  cl.toggle("present", state.mode === "present");
  render(root, TOOLS.map((t) => t
    ? h("button", { class: state.tool === t[0] ? "on" : "", "data-tip": t[2], onclick: () => setTool(t[0]) }, t[1])
    : h("hr")));
}

/** @param {string} tool */
export function setTool(tool) {
  state.tool = tool;
  state.connectFrom = null;
  emit();
}

/** Flow colors used on this page. @param {HTMLElement} root */
export function renderLegend(root) {
  const used = new Set((page().links ?? []).map((l) => l.flow).filter(Boolean));
  render(root, Object.entries(FLOWS).filter(([k]) => used.has(k)).map(([, f]) => h("span", null, h("i", { style: { background: f.color } }), f.label)));
}

/** @param {HTMLElement} root */
export function renderZoom(root) {
  render(root,
    h("button", { title: "Zoom out", onclick: () => zoomBy(1 / 1.2) }, "−"),
    h("span", null, `${Math.round(state.view.k * 100)}%`),
    h("button", { title: "Zoom in", onclick: () => zoomBy(1.2) }, "+"),
    h("button", { title: "Fit (F)", onclick: () => { fit(); renderCanvas(); emit(); } }, "⤢"));
}

/** Page tabs, like draw.io. @param {HTMLElement} root */
export function renderPages(root) {
  const p = page();
  render(root,
    state.doc.pages.map((pg, i) => h("button", {
      class: `page ${pg.id === p.id ? "on" : ""}`,
      title: `${pg.id} — double-click to rename`,
      onclick: () => { if (pg.id !== p.id) { setPage(pg.id); requestAnimationFrame(fit); } },
      ondblclick: () => {
        const name = prompt("Page name:", pg.name);
        if (name) mutate((d) => { const q = d.pages.find((x) => x.id === pg.id); if (q) q.name = name; });
      },
    }, h("span", { class: "n" }, i + 1), pg.name)),
    h("button", { class: "add", onclick: addPage }, "+ Page"),
    h("span", { class: "meta" }, `${p.nodes.length} blocks · ${(p.links ?? []).length} links · ${(p.steps ?? []).length} steps`),
  );
}

function addPage() {
  const name = prompt("New page name:", `Page ${state.doc.pages.length + 1}`);
  if (!name) return;
  let id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "page";
  const used = new Set(state.doc.pages.map((x) => x.id));
  for (let i = 2; used.has(id); i++) id = `${id.replace(/-\d+$/, "")}-${i}`;
  mutate((d) => { d.pages.push({ id, name, nodes: [], links: [] }); });
  setPage(id);
  requestAnimationFrame(fit);
}
