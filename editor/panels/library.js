// @ts-check
// Left panel: every component in components/ and custom-components/, grouped by category.
// Drag a tile onto the canvas, or click it to drop it in the middle of the view.
// Hold ⌥ Option (Alt) over the canvas for the same list as a floating palette (panels/quickadd.js).
import { h, render } from "../dom.js";
import { el } from "../../iso/primitives.js";
import { registry, fileOf } from "../registry.js";
import { addNode, centerTile, drawNode, freeTileNear } from "../canvas.js";
import { state } from "../store.js";
import { openComponentForm } from "./componentform.js";

const ORDER = ["Custom", "Compute", "Languages", "Network", "Data", "Clients", "AI", "Observability", "Security", "DevOps", "External"];
const CAT_COLOR = { Custom: "#b9dea0", Compute: "#9fb6ea", Languages: "#f7d77c", Network: "#e4dccd", Data: "#c3b4ef", Clients: "#f3cd5e", AI: "#a493dd", Observability: "#a9d68b", Security: "#ec9a90", DevOps: "#9fb6ea", External: "#f3a978" };
let query = "";

/** @param {HTMLElement} root */
export function renderLibrary(root) {
  const q = query.toLowerCase();
  const all = registry.all().filter((c) => !q || `${c.name} ${c.type} ${c.category} ${c.description ?? ""}`.toLowerCase().includes(q));
  const cats = categoriesOf(all);
  /** @type {SVGSVGElement[]} */
  const previews = [];

  render(root,
    h("h3", null, "Components", h("span", { title: "Files in components/ and custom-components/" }, `${registry.types().length}`)),
    h("input", {
      placeholder: "⌕ Search components…", value: query, "data-bind": "search",
      oninput: (e) => { query = e.target.value; renderLibrary(root); },
    }),
    h("button", { class: "btn small", style: { justifyContent: "center" }, onclick: () => openComponentForm() }, "＋ New component"),
    h("div", { class: "lib-scroll" },
      registry.failures().map(([f, msg]) => h("div", { class: "fail" }, `✕ ${f}: ${msg}`)),
      cats.map((cat) => {
        const items = all.filter((c) => c.category === cat).sort((a, b) => a.name.localeCompare(b.name));
        return h("div", null,
          h("div", { class: "cat-head" }, h("span", { class: "dot", style: { background: CAT_COLOR[cat] ?? "#e4dccd" } }), cat, h("span", { class: "count" }, items.length)),
          h("div", { class: "tiles" }, items.map((c) => (c.custom ? editable(c, componentTile(c, previews)) : componentTile(c, previews)))));
      }),
      !all.length ? h("div", { class: "muted" }, "No match.") : null,
      h("div", { class: "mykit" }, "📁 your components are saved in ", h("code", null, "custom-components/"), " (not in git)"),
    ),
  );
  fitPreviews(previews);
}

/** Adds the ✎ button to the tile of a custom component. */
function editable(c, tile) {
  tile.append(h("button", { class: "tile-edit", title: `Edit ${c.name}`, "aria-label": `Edit ${c.name}`, onclick: (e) => { e.stopPropagation(); openComponentForm(c.custom); } }, "✎"));
  return tile;
}

/**
 * One draggable tile (preview + name). Drag it onto the canvas, or click to add it in the middle of the view.
 * Push its preview into `previews`, then call fitPreviews() once the tiles are in the DOM.
 * @param {import("../../iso/schema.js").ComponentDef} c
 * @param {SVGSVGElement[]} previews
 * @param {{ ondragstart?: (e: DragEvent) => void, ondragend?: (e: DragEvent) => void }} [hooks]
 */
export function componentTile(c, previews, hooks = {}) {
  const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg")));
  const g = /** @type {SVGGElement} */ (el("g", {}, svg));
  drawNode(g, { id: c.type, type: c.type, at: [0, 0] });
  previews.push(svg);
  return h("div", {
    class: "tile", draggable: "true", title: `${c.description ?? c.name}\n(${fileOf(c)})`,
    ondragstart: (e) => { e.dataTransfer.setData("text/iso-type", c.type); e.dataTransfer.effectAllowed = "copyMove"; hooks.ondragstart?.(e); },
    ondragend: (e) => hooks.ondragend?.(e),
    onclick: () => state.mode === "design" && addNode(c.type, freeTileNear(centerTile())),
  }, svg, c.name);
}

/** Fit each preview's viewBox to its drawing (needs the DOM to measure). @param {SVGSVGElement[]} previews */
export function fitPreviews(previews) {
  for (const svg of previews) {
    const b = /** @type {SVGGElement} */ (svg.firstChild).getBBox();
    const pad = 6, size = Math.max(b.width, b.height * 4 / 3);
    svg.setAttribute("viewBox", `${b.x + b.width / 2 - size / 2 - pad} ${b.y + b.height / 2 - (size * 3) / 8 - pad} ${size + pad * 2} ${(size * 3) / 4 + pad * 2}`);
  }
}

/** Categories in library order. @param {import("../../iso/schema.js").ComponentDef[]} all */
export const categoriesOf = (all) => [...new Set(all.map((c) => c.category))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
export { CAT_COLOR };

const rank = (c) => (ORDER.includes(c) ? ORDER.indexOf(c) : 99);
