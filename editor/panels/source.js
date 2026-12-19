// @ts-check
// Source tab: the JSON of the current page exactly as it is on disk, with the
// selection highlighted, plus validation errors. This is what an AI agent edits.
import { h, esc } from "../dom.js";
import { formatJSON } from "../../iso/format.js";
import { state, page } from "../store.js";
import { registry } from "../registry.js";

/** @returns {HTMLElement[]} */
export function sourceView() {
  const p = page();
  const idx = state.doc.pages.indexOf(p);
  const path = `diagrams/${state.name}.json`;
  const lines = formatJSON(p).trimEnd().split("\n");
  const s = state.sel;
  const mark = (line) => {
    if (!s) return false;
    if (s.kind === "link") {
      const [from, to] = s.id.split("->");
      return line.includes(`"from": "${from}"`) && line.includes(`"to": "${to}"`) || line.includes(`"id": "${s.id}"`);
    }
    return line.includes(`"id": "${s.id}"`);
  };
  const pre = h("pre", { class: "code", html: lines.map((l) => `<span class="ln${mark(l) ? " hl" : ""}">${hl(l)}</span>`).join("") });
  requestAnimationFrame(() => pre.querySelector(".hl")?.scrollIntoView({ block: "center" }));
  const def = s?.kind === "node" ? registry.get(p.nodes.find((n) => n.id === s.id)?.type ?? "") : null;

  return [
    h("div", { class: "filehead" },
      h("span", null, "📄 ", h("b", null, path), h("span", { class: "muted" }, ` → pages[${idx}]`)),
      h("span", { class: "live" }, "● watching")),
    state.errors.length ? h("div", { class: "errors" }, h("b", null, `⚠ ${state.errors.length} problem(s)`), state.errors.slice(0, 12).map((e) => h("div", null, e))) : null,
    pre,
    def ? h("div", { class: "filehead" }, h("span", null, "🧩 ", h("b", null, `components/${def.type}.js`)), h("span", { class: "muted" }, def.name)) : null,
    h("div", { class: "hrow" },
      h("button", { class: "btn", style: { flex: 1, justifyContent: "center" }, onclick: () => navigator.clipboard?.writeText(path) }, "⧉ Copy path"),
      h("button", { class: "btn", style: { flex: 1, justifyContent: "center" }, onclick: () => navigator.clipboard?.writeText(formatJSON(p)) }, "⧉ Copy page JSON")),
    h("div", { class: "note" }, "Edit the file in your editor (or let an AI agent do it) — the canvas reloads on save. Check it with ", h("code", null, "npm run validate"), "."),
  ];
}

/** Minimal JSON syntax highlight for one line. */
function hl(line) {
  return esc(line)
    .replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2')
    .replace(/(:\s*|\[\s*|,\s*)(&quot;.*?&quot;)/g, '$1<span class="s">$2</span>')
    .replace(/([:\[,]\s*)(-?\d+(\.\d+)?)/g, '$1<span class="n">$2</span>');
}
