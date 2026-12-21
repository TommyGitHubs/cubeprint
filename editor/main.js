// @ts-check
// Boot + glue: load components and the diagram, wire panels, keyboard and live reload.
import { h, render } from "./dom.js";
import { state, subscribe, emit, load, listDiagrams, setPage, undo, redo, page, revalidate, canUndo, canRedo } from "./store.js";
import { registry } from "./registry.js";
import { mountCanvas, renderCanvas, fit, deleteSelection, duplicateSelection, nudge, isTyping } from "./canvas.js";
import { renderTopbar } from "./panels/topbar.js";
import { renderLibrary } from "./panels/library.js";
import { mountQuickAdd } from "./panels/quickadd.js";
import { renderLibTabs, renderTree } from "./panels/diagrams.js";
import { renderStageTop, renderToolbar, renderLegend, renderZoom, renderPages, setTool } from "./panels/stage.js";
import { renderStepbar, renderNarration, setMode, goStep } from "./panels/present.js";
import { inspectorView } from "./panels/inspector.js";
import { stepsView } from "./panels/steps.js";
import { sourceView } from "./panels/source.js";
import { mountLayout, togglePanel } from "./layout.js";
import { mountTooltip } from "./tooltip.js";

const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

// ---------- panels: re-render only what changed ----------
/** Render `fn` into `root` only when `key()` changes. */
function part(root, key, fn) {
  let last = "";
  return () => {
    const k = key();
    if (k === last) return;
    last = k;
    fn(root);
  };
}
const docKey = () => JSON.stringify([state.doc, state.pageId, state.step, state.mode]);
const parts = [
  part($("topbar"), () => JSON.stringify([state.name, state.doc.title, state.saveState, state.mode, state.errors.length, state.tree.folders, canUndo(), canRedo()]), renderTopbar),
  part($("libTabs"), () => JSON.stringify([state.diagrams.length, registry.version()]), renderLibTabs),
  part($("tree"), () => JSON.stringify([state.tree, state.name, state.pageId, state.doc.title, state.doc.pages.map((p) => [p.id, p.name])]), renderTree),
  part($("stageTop"), () => JSON.stringify([page().kpis, state.paused]), renderStageTop),
  part($("toolbar"), () => state.tool + state.mode, renderToolbar),
  part($("legend"), () => JSON.stringify(page().links), renderLegend),
  part($("zoom"), () => String(state.view.k), renderZoom),
  part($("pages"), () => JSON.stringify([state.doc.pages.map((p) => [p.id, p.name, p.nodes.length, p.links?.length, p.steps?.length]), state.pageId]), renderPages),
  part($("stepbar"), () => JSON.stringify([page().steps?.map((s) => s.title), state.step, state.mode]), renderStepbar),
  part($("narration"), docKey, renderNarration),
  part($("tabs"), () => state.tab + (page().steps?.length ?? 0), renderTabs),
  part($("sidebody"), () => JSON.stringify([docKey(), state.sel, state.tab, state.errors, state.name, registry.version()]), renderSide),
];

function renderTabs(root) {
  const tabs = [["inspect", "Inspect"], ["steps", `Steps${page().steps?.length ? ` · ${page().steps?.length}` : ""}`], ["source", "{ } Source"]];
  render(root, tabs.map(([id, label]) => h("button", { class: state.tab === id ? "on" : "", onclick: () => { state.tab = id; emit(); } }, label)));
}
function renderSide(root) {
  render(root, ...(state.tab === "steps" ? stepsView() : state.tab === "source" ? sourceView() : inspectorView()));
}

subscribe(() => {
  if (!state.doc) return;
  renderCanvas();
  for (const p of parts) p();
});

// ---------- toast ----------
let toastTimer = 0;
export function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove("show"), 1800);
}

// ---------- keyboard ----------
window.addEventListener("keydown", (e) => {
  if (isTyping()) {
    if (e.key === "Escape") /** @type {HTMLElement} */ (document.activeElement)?.blur();
    return;
  }
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key.toLowerCase();
  if (mod && k === "z") { e.preventDefault(); return e.shiftKey ? redo() : undo(); }
  if (mod && k === "y") { e.preventDefault(); return redo(); }
  if (mod && k === "s") { e.preventDefault(); return toast("Saved automatically ✓"); }

  if (state.mode === "present") {
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); goStep(state.step + 1); }
    if (e.key === "ArrowLeft") goStep(state.step - 1);
    if (e.key === "Escape") setMode("design");
    if (k === "f") { fit(); emit(); }
    return;
  }
  if (mod && k === "d") { e.preventDefault(); return duplicateSelection(); }
  if (mod) return;
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return deleteSelection(); }
  if (e.key === "Escape") { state.sel = null; state.connectFrom = null; state.tool = "select"; return emit(); }
  const arrows = { ArrowUp: [-1, -1], ArrowDown: [1, 1], ArrowLeft: [-1, 1], ArrowRight: [1, -1] };
  if (arrows[e.key] && state.sel) { e.preventDefault(); return nudge(...arrows[e.key]); }
  const tools = { v: "select", h: "hand", c: "connect", r: "region", t: "text" };
  if (tools[k]) return setTool(tools[k]);
  if (k === "f") { fit(); return emit(); }
  if (k === "p") return setMode("present");
  if (e.key === "[") return togglePanel("lib");
  if (e.key === "]") return togglePanel("side");
});

// ---------- live reload ----------
function connectEvents() {
  const es = new EventSource("/api/events");
  es.onmessage = async (msg) => {
    const evt = JSON.parse(msg.data);
    if (evt.kind === "app") return location.reload();
    if (evt.kind === "components") {
      await (evt.file.startsWith("custom-components/") ? registry.loadCustom() : registry.load());
      revalidate();
      renderLibrary($("library"));
      toast(`↻ ${evt.file}`);
      return emit();
    }
    if (evt.kind === "diagrams") {
      await listDiagrams();
      if (evt.file === `diagrams/${state.name}.json` && state.diagrams.includes(state.name)) {
        await load(state.name, { external: true });
        toast(`↻ ${evt.file} changed on disk`);
      }
      emit();
    }
  };
}

// ---------- boot ----------
async function boot() {
  mountLayout();
  mountTooltip();
  mountCanvas(/** @type {SVGSVGElement} */ (/** @type {unknown} */ ($("canvas"))));
  mountQuickAdd(/** @type {HTMLElement} */ ($("canvas").parentElement));
  await registry.load();
  renderLibrary($("library"));
  const names = await listDiagrams();
  const params = new URLSearchParams(location.search);
  const name = params.get("d") && names.includes(/** @type {string} */ (params.get("d"))) ? /** @type {string} */ (params.get("d")) : names[0];
  if (!name) {
    render($("sidebody"), h("div", { class: "note" }, "No diagrams yet. Create or import one in the Diagrams tab (left)."));
    state.doc = { title: "—", pages: [{ id: "page-1", name: "Page 1", nodes: [] }] };
    emit();
  } else {
    await load(name);
    const p = params.get("p");
    if (p && state.doc.pages.some((x) => x.id === p)) setPage(p);
  }
  requestAnimationFrame(() => { fit(); emit(); });
  window.addEventListener("resize", () => emit());
  connectEvents();
}

boot().catch((err) => {
  console.error(err);
  const pre = document.createElement("pre");
  pre.style.cssText = "padding:20px;color:#9b2c22";
  pre.textContent = `Cubeprint failed to start:\n${err?.stack ?? err}\n\nRun it with: npm run dev`;
  document.body.replaceChildren(pre);
});
