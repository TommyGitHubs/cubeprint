// @ts-check
// Left panel: every component in components/, grouped by category.
// Drag a tile onto the canvas, or click it to drop it in the middle of the view.
import { h, render } from "../dom.js";
import { el } from "../../iso/primitives.js";
import { registry } from "../registry.js";
import { addNode, centerTile, drawNode, freeTileNear } from "../canvas.js";
import { state } from "../store.js";

const ORDER = ["Compute", "Network", "Data", "Clients"];
const CAT_COLOR = { Compute: "#9fb6ea", Network: "#e4dccd", Data: "#c3b4ef", Clients: "#f3cd5e" };
let query = "";

/** @param {HTMLElement} root */
export function renderLibrary(root) {
  const q = query.toLowerCase();
  const all = registry.all().filter((c) => !q || `${c.name} ${c.type} ${c.category} ${c.description ?? ""}`.toLowerCase().includes(q));
  const cats = [...new Set(all.map((c) => c.category))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  /** @type {SVGSVGElement[]} */
  const previews = [];

  render(root,
    h("h3", null, "Components", h("span", { title: "Files in components/" }, `${registry.types().length}`)),
    h("input", {
      placeholder: "⌕ Search components…", value: query, "data-bind": "search",
      oninput: (e) => { query = e.target.value; renderLibrary(root); },
    }),
    h("div", { class: "lib-scroll" },
      registry.failures().map(([f, msg]) => h("div", { class: "fail" }, `✕ components/${f}: ${msg}`)),
      cats.map((cat) => {
        const items = all.filter((c) => c.category === cat).sort((a, b) => a.name.localeCompare(b.name));
        return h("div", null,
          h("div", { class: "cat-head" }, h("span", { class: "dot", style: { background: CAT_COLOR[cat] ?? "#e4dccd" } }), cat, h("span", { class: "count" }, items.length)),
          h("div", { class: "tiles" }, items.map((c) => {
            const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg")));
            const g = /** @type {SVGGElement} */ (el("g", {}, svg));
            drawNode(g, { id: c.type, type: c.type, at: [0, 0] });
            previews.push(svg);
            return h("div", {
              class: "tile", draggable: "true", title: `${c.description ?? c.name}\n(components/${c.type}.js)`,
              ondragstart: (e) => e.dataTransfer.setData("text/iso-type", c.type),
              onclick: () => state.mode === "design" && addNode(c.type, freeTileNear(centerTile())),
            }, svg, c.name);
          })));
      }),
      !all.length ? h("div", { class: "muted" }, "No match.") : null,
      h("div", { class: "mykit" }, "📁 components/ · ", registry.types().length, " loaded", h("br"), "copy ", h("code", null, "_template.js"), " → new file appears here"),
    ),
  );
  // fit each preview to its drawing (needs the DOM to measure)
  for (const svg of previews) {
    const b = /** @type {SVGGElement} */ (svg.firstChild).getBBox();
    const pad = 6, size = Math.max(b.width, b.height * 4 / 3);
    svg.setAttribute("viewBox", `${b.x + b.width / 2 - size / 2 - pad} ${b.y + b.height / 2 - (size * 3) / 8 - pad} ${size + pad * 2} ${(size * 3) / 4 + pad * 2}`);
  }
}

const rank = (c) => (ORDER.includes(c) ? ORDER.indexOf(c) : 99);
