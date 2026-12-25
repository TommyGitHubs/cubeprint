// @ts-check
// Top bar: breadcrumb (folder / file → opens the Diagrams tab), title, save state, mode switch, undo/redo, export.
import { h, render } from "../dom.js";
import { state, page, emit, mutate, undo, redo, canUndo, canRedo } from "../store.js";
import { folderLabel, setLibTab, openMenu } from "./diagrams.js";
import { exportPage, exportGrid, setExportGrid } from "../export.js";
import { setMode } from "./present.js";

const SAVE_TEXT = { saved: "● saved", saving: "○ saving…", unsaved: "○ unsaved", error: "✕ save failed", reloaded: "↻ reloaded from disk" };

/** @param {HTMLElement} root */
export function renderTopbar(root) {
  const present = state.mode === "present";
  render(root,
    h("div", { class: "logo" },
      h("img", { src: "brand/logo.svg", width: 28, height: 28, alt: "" }),
      h("span", null, "Cube", h("b", null, "print"))),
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
    h("button", { class: "btn primary", "data-tip": "Export", "data-tip-desc": "Download the current page as SVG, PNG, JPG, PDF or animated GIF. The floor grid is included unless you turn it off in this menu.", onclick: exportMenu }, "⇪ Export ▾"),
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
    ["GIF — animated, moving packets", () => exportGif("gif")],
    ...(page().steps?.length ? [/** @type {[string, () => void]} */ (["GIF — plays the steps, like Present", () => exportGif("gif-steps")])] : []),
  ]);
}

/** A GIF takes a few seconds, so its progress shows in the toast. */
let making = false;
/** @param {"gif" | "gif-steps"} format */
async function exportGif(format) {
  if (making) return;
  making = true;
  const t = /** @type {HTMLElement} */ (document.getElementById("toast"));
  const show = (/** @type {number} */ share) => { t.textContent = `Making GIF… ${Math.round(share * 100)}%`; t.classList.add("show"); };
  show(0);
  try {
    await exportPage(format, show);
  } catch (err) {
    alert(`Export failed: ${/** @type {Error} */ (err).message}`);
  } finally {
    making = false;
    t.classList.remove("show");
  }
}
