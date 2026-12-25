// @ts-check
// Top bar: breadcrumb (folder / file → opens the Diagrams tab), title, save state, mode switch, undo/redo, export.
import { h, render } from "../dom.js";
import { state, page, emit, mutate, undo, redo, canUndo, canRedo } from "../store.js";
import { folderLabel, setLibTab, openMenu } from "./diagrams.js";
import { exportPage, exportMovie, exportGrid, setExportGrid, exportSize, setExportSize } from "../export.js";
import { SIZES } from "../movie.js";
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
    h("button", { class: "btn primary", "data-tip": "Export", "data-tip-desc": "Download the current page as SVG, PNG, JPG, PDF, animated GIF or MP4 video. The floor grid is included unless you turn it off in this menu.", onclick: exportMenu }, "⇪ Export ▾"),
  );
}

/** Export menu: grid toggle and animation size (both keep it open) + one item per format. @param {MouseEvent} e */
function exportMenu(e) {
  const still = (/** @type {import("../export.js").StillFormat} */ f) => () => exportPage(f).catch((err) => alert(`Export failed: ${err.message}`));
  const movie = (/** @type {import("../export.js").MovieFormat} */ f) => () => makeMovie(f);
  const steps = !!page().steps?.length;
  openMenu(e, [
    h("label", { class: "menu-check" },
      h("input", { type: "checkbox", checked: exportGrid(), onchange: (ev) => setExportGrid(ev.target.checked) }),
      "Include grid"),
    "-",
    ["SVG — vector, editable", still("svg")],
    ["PNG — image, sharp (2×)", still("png")],
    ["JPG — image, smaller file", still("jpg")],
    ["PDF — one page, for docs & print", still("pdf")],
    "-",
    sizePicker(),
    ["GIF — moving packets", movie("gif")],
    ...(steps ? [["GIF — plays the steps", movie("gif-steps")]] : []),
    ["MP4 — video, moving packets", movie("mp4")],
    ...(steps ? [["MP4 — video, plays the steps", movie("mp4-steps")]] : []),
  ]);
}

/** Small | Medium | High, for GIF and MP4. */
function sizePicker() {
  const buttons = Object.entries(SIZES).map(([size, px]) => h("button", {
    "data-size": size, "data-tip": `${px} px`, "data-tip-desc": "Longest side of the diagram in GIF and MP4 files.",
    onclick: () => { setExportSize(/** @type {keyof SIZES} */ (size)); mark(); },
  }, size[0].toUpperCase() + size.slice(1)));
  const mark = () => buttons.forEach((b) => {
    const on = b.dataset.size === exportSize();
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  mark();
  return h("div", { class: "menu-size" }, "Size", h("div", { class: "seg", role: "group", "aria-label": "GIF and MP4 size" }, buttons));
}

/** GIFs and videos take a while, so their progress shows in the toast. */
let making = false;
/** @param {import("../export.js").MovieFormat} format */
async function makeMovie(format) {
  if (making) return;
  making = true;
  const t = /** @type {HTMLElement} */ (document.getElementById("toast"));
  const what = format.startsWith("mp4") ? "video" : "GIF";
  const show = (/** @type {number} */ share) => { t.textContent = `Making ${what}… ${Math.round(share * 100)}%`; t.classList.add("show"); };
  show(0);
  try {
    await exportMovie(format, show);
  } catch (err) {
    alert(`Export failed: ${/** @type {Error} */ (err).message}`);
  } finally {
    making = false;
    t.classList.remove("show");
  }
}
