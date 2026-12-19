// @ts-check
// Top bar: diagram picker, title, save state, mode switch, undo/redo, export.
import { h, render, download } from "../dom.js";
import { state, emit, mutate, load, createDiagram, undo, redo, canUndo, canRedo } from "../store.js";
import { exportSVG } from "../canvas.js";
import { setMode } from "./present.js";

const SAVE_TEXT = { saved: "● saved", saving: "○ saving…", unsaved: "○ unsaved", error: "✕ save failed", reloaded: "↻ reloaded from disk" };

/** @param {HTMLElement} root */
export function renderTopbar(root) {
  const present = state.mode === "present";
  render(root,
    h("div", { class: "logo" },
      h("span", { html: '<svg width="24" height="24" viewBox="0 0 26 26"><path d="M13 3 23 8.5 13 14 3 8.5Z" fill="#b9dea0" stroke="#232323" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 8.5V17l10 5.5V14ZM23 8.5V17l-10 5.5V14Z" fill="#7fb865" stroke="#232323" stroke-width="1.6" stroke-linejoin="round"/></svg>', style: { display: "flex" } }),
      "Iso ", h("b", null, "Studio")),
    h("div", { class: "doc" },
      h("select", {
        title: "Diagram file (diagrams/*.json)",
        onchange: async (e) => {
          const v = e.target.value;
          if (v === "__new") {
            const name = prompt("New diagram file name (lowercase, dashes):", "my-system")?.trim();
            if (name && /^[a-z0-9][a-z0-9-_]*$/i.test(name)) await createDiagram(name);
            else emit();
          } else await load(v);
        },
      },
        state.diagrams.map((d) => h("option", { value: d, selected: d === state.name }, `${d}.json`)),
        h("option", { value: "__new" }, "+ New diagram…")),
      h("span", {
        class: "title", title: "Click to rename",
        onclick: () => {
          const t = prompt("Diagram title:", state.doc.title);
          if (t !== null) mutate((d) => { d.title = t; });
        },
      }, state.doc.title),
      h("span", { class: `save ${state.saveState}` }, SAVE_TEXT[/** @type {keyof SAVE_TEXT} */ (state.saveState)] ?? state.saveState)),
    h("div", { class: "spacer" }),
    state.errors.length ? h("button", { class: "badge-err", onclick: () => { state.tab = "source"; emit(); } }, `⚠ ${state.errors.length} error${state.errors.length > 1 ? "s" : ""}`) : null,
    h("div", { class: "seg" },
      h("button", { class: present ? "" : "on", onclick: () => setMode("design") }, "✎ Design"),
      h("button", { class: present ? "on" : "", onclick: () => setMode("present") }, "▶ Present")),
    h("button", { class: "ghost", title: "Undo (⌘Z)", disabled: !canUndo(), onclick: undo }, "↶"),
    h("button", { class: "ghost", title: "Redo (⇧⌘Z)", disabled: !canRedo(), onclick: redo }, "↷"),
    h("button", { class: "btn", onclick: () => { state.tab = "source"; if (present) setMode("design"); emit(); } }, "{ } Source"),
    h("button", { class: "btn primary", title: "Download the current page as SVG", onclick: () => download(`${state.name}-${state.pageId}.svg`, exportSVG()) }, "⇪ Export SVG"),
  );
}
