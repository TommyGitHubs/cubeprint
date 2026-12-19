// @ts-check
// Top bar: breadcrumb (folder / file → opens the Diagrams tab), title, save state, mode switch, undo/redo, export.
import { h, render } from "../dom.js";
import { state, emit, mutate, undo, redo, canUndo, canRedo } from "../store.js";
import { folderLabel, setLibTab, openMenu } from "./diagrams.js";
import { exportPage, exportGrid, setExportGrid } from "../export.js";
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
      h("button", {
        class: "crumb", title: `diagrams/${state.name}.json — click to browse diagrams`,
        onclick: () => setLibTab("diagrams"),
      },
        state.name.includes("/") ? [h("span", { class: "crumb-folder" }, "📁 ", folderLabel(state.name.split("/")[0])), h("span", { class: "sep" }, "/")] : "📄 ",
        h("b", null, state.name.split("/").pop() || "—")),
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
    h("button", { class: "btn primary", "data-tip": "Export", "data-tip-desc": "Download the current page as SVG, PNG, JPG or PDF. The floor grid is included unless you turn it off in this menu.", onclick: exportMenu }, "⇪ Export ▾"),
  );
}

/** Export menu: grid toggle (stays open) + one item per format. @param {MouseEvent} e */
function exportMenu(e) {
  const run = (/** @type {import("../export.js").Format} */ f) => () => exportPage(f).catch((err) => alert(`Export failed: ${err.message}`));
  openMenu(e, [
    h("label", { class: "menu-check" },
      h("input", { type: "checkbox", checked: exportGrid(), onchange: (ev) => setExportGrid(ev.target.checked) }),
      "Include grid"),
    "-",
    ["SVG — vector, editable", run("svg")],
    ["PNG — image, sharp (2×)", run("png")],
    ["JPG — image, smaller file", run("jpg")],
    ["PDF — one page, for docs & print", run("pdf")],
  ]);
}
