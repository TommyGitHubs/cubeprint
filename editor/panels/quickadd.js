// @ts-check
// Quick-add palette: hold ⌥ Option (Alt) and the component list pops up over the canvas,
// next to the pointer. Drag tiles out of it onto the canvas (as many as you like while
// you keep holding); release ⌥ to close it. Clicking a tile adds it in the middle of the view.
import { h, render } from "../dom.js";
import { registry } from "../registry.js";
import { state } from "../store.js";
import { isTyping } from "../canvas.js";
import { componentTile, fitPreviews, categoriesOf, CAT_COLOR } from "./library.js";

const HOLD_MS = 160; // a quick tap of ⌥ (or ⌥ + another key) doesn't open it

/** @type {HTMLElement | null} */
let box = null;
let timer = 0;
let altDown = false;
let dragging = false;
/** last pointer position, viewport coords */
let mouse = { x: -1, y: -1 };

/** @param {HTMLElement} host  the .canvas element the palette floats in */
export function mountQuickAdd(host) {
  window.addEventListener("pointermove", (e) => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  window.addEventListener("dragover", (e) => { mouse = { x: e.clientX, y: e.clientY }; altDown = e.altKey; });

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Alt") { cancelTimer(); return; } // ⌥ used as a modifier for something else
    if (e.repeat || altDown) return;
    altDown = true;
    if (e.metaKey || e.ctrlKey || e.shiftKey || isTyping() || state.mode !== "design") return;
    cancelTimer();
    timer = window.setTimeout(() => { timer = 0; if (altDown) open(host); }, HOLD_MS);
  });
  window.addEventListener("keyup", (e) => {
    if (e.key !== "Alt") return;
    altDown = false;
    cancelTimer();
    if (!dragging) close();
  });
  window.addEventListener("blur", () => { altDown = false; cancelTimer(); if (!dragging) close(); });
  // Alt+click etc. shouldn't leave it open if keyup got lost
  window.addEventListener("pointerdown", (e) => { if (box && !e.altKey && !box.contains(/** @type {Node} */ (e.target))) close(); });
}

function cancelTimer() { if (timer) { clearTimeout(timer); timer = 0; } }

/** @param {HTMLElement} host */
function open(host) {
  if (box) return;
  box = h("div", { class: "quickadd", role: "dialog", "aria-label": "Quick add components" });
  host.append(box);
  fill(box);

  // place next to the pointer, kept inside the canvas
  const r = host.getBoundingClientRect();
  const w = box.offsetWidth, hgt = box.offsetHeight, gap = 14;
  const inside = mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom;
  let x = inside ? mouse.x - r.left + gap : (r.width - w) / 2;
  let y = inside ? mouse.y - r.top - hgt / 2 : (r.height - hgt) / 2;
  if (inside && x + w > r.width - 8) x = mouse.x - r.left - w - gap; // flip to the left of the pointer
  x = Math.max(8, Math.min(x, r.width - w - 8));
  y = Math.max(8, Math.min(y, r.height - hgt - 8));
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
}

/** @param {HTMLElement} root */
function fill(root) {
  const all = registry.all();
  /** @type {SVGSVGElement[]} */
  const previews = [];
  const hooks = {
    ondragstart: () => {
      dragging = true;
      // let the drop land on the canvas even under the palette (after the browser grabbed the drag image)
      setTimeout(() => box?.classList.add("dragging"), 0);
    },
    /** @param {DragEvent} e */
    ondragend: (e) => {
      dragging = false;
      box?.classList.remove("dragging");
      if (!e.altKey && !altDown) close();
    },
  };
  render(root,
    h("div", { class: "qa-head" }, "Components", h("span", null, "hold ⌥ · drag onto the canvas")),
    h("div", { class: "qa-scroll" },
      categoriesOf(all).map((cat) => {
        const items = all.filter((c) => c.category === cat).sort((a, b) => a.name.localeCompare(b.name));
        return h("div", { class: "qa-cat" },
          h("div", { class: "cat-head" }, h("span", { class: "dot", style: { background: CAT_COLOR[cat] ?? "#e4dccd" } }), cat, h("span", { class: "count" }, items.length)),
          h("div", { class: "tiles" }, items.map((c) => componentTile(c, previews, hooks))));
      }),
    ),
  );
  fitPreviews(previews);
}

function close() {
  box?.remove();
  box = null;
  dragging = false;
}
