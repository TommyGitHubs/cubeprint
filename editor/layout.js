// @ts-check
// Resizable / collapsible side panels (library on the left, inspector on the right).
// Widths live in CSS variables on .workspace; the layout is remembered in localStorage.
import { emit } from "./store.js";

const KEY = "iso.layout";
const LIMITS = { lib: [180, 520], side: [260, 640] };
/** Drag this far below the minimum width and the panel collapses. */
const SNAP = 70;
/** The canvas never gets narrower than this; side panels give way first. */
const MIN_STAGE = 360;
const RAIL = 34, GUTTERS = 24;

/** @type {{lib: number, side: number, libCollapsed: boolean, sideCollapsed: boolean}} */
const layout = { lib: 236, side: 316, libCollapsed: false, sideCollapsed: false };

const ws = () => /** @type {HTMLElement} */ (document.querySelector(".workspace"));
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

/** Room the two side panels may share in the current window. */
function room() {
  const w = ws(), cs = getComputedStyle(w);
  return w.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - GUTTERS - MIN_STAGE;
}

/** Widths actually used: the saved ones, squeezed (inspector first) to keep the canvas usable. */
function effective() {
  let lib = layout.libCollapsed ? RAIL : layout.lib;
  let side = layout.sideCollapsed ? RAIL : layout.side;
  let over = lib + side - room();
  if (over > 0 && !layout.sideCollapsed) { const d = Math.min(over, side - LIMITS.side[0]); side -= d; over -= d; }
  if (over > 0 && !layout.libCollapsed) { const d = Math.min(over, lib - LIMITS.lib[0]); lib -= d; over -= d; }
  return { lib, side };
}

function apply() {
  const w = ws();
  const eff = effective();
  // present mode keeps its own fixed inspector width (see style.css)
  w.style.setProperty("--lib-w", `${eff.lib}px`);
  w.style.setProperty("--side-w", `${eff.side}px`);
  document.body.classList.toggle("lib-collapsed", layout.libCollapsed);
  document.body.classList.toggle("side-collapsed", layout.sideCollapsed);
  for (const g of document.querySelectorAll(".gutter")) {
    const which = /** @type {"lib"|"side"} */ (/** @type {HTMLElement} */ (g).dataset.panel);
    const collapsed = which === "lib" ? layout.libCollapsed : layout.sideCollapsed;
    const btn = /** @type {HTMLElement} */ (g.querySelector(".fold"));
    // the arrow points where the panel will move
    btn.textContent = (which === "lib") === collapsed ? "›" : "‹";
    btn.title = `${collapsed ? "Expand" : "Collapse"} ${which === "lib" ? "components" : "inspector"} ( ${which === "lib" ? "[" : "]"} )`;
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch {}
}

/** Re-layout, persist, and redraw the canvas (its size changed). */
function commit() {
  apply();
  save();
  requestAnimationFrame(() => emit());
}

/** Toggle a panel open/closed. @param {"lib"|"side"} which */
export function togglePanel(which) {
  if (which === "lib") layout.libCollapsed = !layout.libCollapsed;
  else layout.sideCollapsed = !layout.sideCollapsed;
  commit();
}

/** Expand a panel if it is collapsed. @param {"lib"|"side"} which */
export function openPanel(which) {
  if (which === "lib" ? layout.libCollapsed : layout.sideCollapsed) togglePanel(which);
}

/** @param {HTMLElement} gutter @param {"lib"|"side"} which */
function wireGutter(gutter, which) {
  const fold = /** @type {HTMLElement} */ (gutter.querySelector(".fold"));
  fold.addEventListener("click", (e) => { e.stopPropagation(); togglePanel(which); });
  fold.addEventListener("pointerdown", (e) => e.stopPropagation());
  gutter.addEventListener("dblclick", () => togglePanel(which));

  gutter.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    gutter.setPointerCapture(e.pointerId);
    document.body.classList.add("resizing");
    const box = ws().getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(ws()).paddingLeft) || 0;
    let raf = 0;
    /** @param {PointerEvent} ev */
    const move = (ev) => {
      const raw = which === "lib" ? ev.clientX - box.left - pad : box.right - pad - ev.clientX;
      const [lo] = LIMITS[which];
      const collapsed = raw < lo - SNAP;
      const other = which === "lib" ? (layout.sideCollapsed ? RAIL : LIMITS.side[0]) : (layout.libCollapsed ? RAIL : LIMITS.lib[0]);
      const max = Math.max(lo, Math.min(LIMITS[which][1], room() - other));
      const v = clamp(raw, [lo, max]);
      if (which === "lib") { layout.libCollapsed = collapsed; if (!collapsed) layout.lib = v; }
      else { layout.sideCollapsed = collapsed; if (!collapsed) layout.side = v; }
      // the panel being dragged wins: squeeze the other one's saved width to fit
      const e = effective();
      if (which === "lib" && !collapsed) layout.side = layout.sideCollapsed ? layout.side : e.side;
      if (which === "side" && !collapsed) layout.lib = layout.libCollapsed ? layout.lib : e.lib;
      apply();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => emit());
    };
    const up = () => {
      gutter.removeEventListener("pointermove", move);
      gutter.removeEventListener("pointerup", up);
      gutter.removeEventListener("pointercancel", up);
      document.body.classList.remove("resizing");
      commit();
    };
    gutter.addEventListener("pointermove", move);
    gutter.addEventListener("pointerup", up);
    gutter.addEventListener("pointercancel", up);
  });
}

/** Read the saved layout, wire the gutters and the collapsed-panel rails. */
export function mountLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object") {
      if (typeof saved.lib === "number") layout.lib = clamp(saved.lib, LIMITS.lib);
      if (typeof saved.side === "number") layout.side = clamp(saved.side, LIMITS.side);
      layout.libCollapsed = !!saved.libCollapsed;
      layout.sideCollapsed = !!saved.sideCollapsed;
    }
  } catch {}
  for (const g of document.querySelectorAll(".gutter")) {
    const el = /** @type {HTMLElement} */ (g);
    wireGutter(el, /** @type {"lib"|"side"} */ (el.dataset.panel));
  }
  // a collapsed panel is a thin rail: clicking it opens the panel again
  for (const [sel, which] of /** @type {const} */ ([[".lib", "lib"], [".side", "side"]])) {
    document.querySelector(sel)?.addEventListener("click", () => {
      if (document.body.classList.contains("present")) return;
      if (which === "lib" ? layout.libCollapsed : layout.sideCollapsed) togglePanel(which);
    });
  }
  window.addEventListener("resize", apply);
  apply();
}
