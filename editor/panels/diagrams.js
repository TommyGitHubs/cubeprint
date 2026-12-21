// @ts-check
// Left panel, "Diagrams" tab: diagrams/ as a folder tree (see tools/tree.js for the layout on disk).
//   click a diagram → open it · ▸ → its pages · drag a diagram onto a folder → move the file
//   ⋯ / right-click → rename, color, export, import into, delete (empty folders)
//   ⇣ Import: diagram .json files or .iso.json bundles · ⇡ Export: a diagram (.json), a folder or everything (bundle)
// The left panel's two tabs (Diagrams | Components) are switched here too.
import { h, render, download } from "../dom.js";
import { state, emit, load, setPage, listDiagrams, createDiagram, flushSave, WRITE } from "../store.js";
import { registry } from "../registry.js";
import { fit } from "../canvas.js";
import { openPanel } from "../layout.js";
import { formatJSON } from "../../iso/format.js";
import { COLORS } from "../../iso/tokens.js";
import { validateCustom, normalizeCustom } from "../../iso/custom.js";
import { saveCustom, refreshCustom } from "./componentform.js";

const NAME = /^[a-z0-9][a-z0-9-_]*$/i;
const FOLDER_COLORS = ["sand", "purple", "green", "blue", "orange", "red", "yellow", "ink"];
const LS_TAB = "iso.libTab", LS_OPEN = "iso.tree.open";

/** "diagrams" | "components" */
export let libTab = localStorage.getItem(LS_TAB) === "components" ? "components" : "diagrams";
/** expanded folders ("f:<id>") and diagrams ("d:<name>") */
const opened = new Set(JSON.parse(localStorage.getItem(LS_OPEN) ?? "[]"));
let query = "";
/** @type {HTMLElement | null} */ let treeRoot = null;

// ------------------------------------------------------------------ tabs
/** @param {HTMLElement} root */
export function renderLibTabs(root) {
  const tab = (id, label, count) => h("button", { class: libTab === id ? "on" : "", onclick: () => setLibTab(id) }, label, h("small", null, count));
  render(root,
    tab("diagrams", "Diagrams", state.diagrams.length),
    tab("components", "Components", registry.types().length));
  /** @type {HTMLElement} */ (document.getElementById("tree")).hidden = libTab !== "diagrams";
  /** @type {HTMLElement} */ (document.getElementById("library")).hidden = libTab !== "components";
}

/** @param {"diagrams"|"components"} id */
export function setLibTab(id) {
  libTab = id;
  localStorage.setItem(LS_TAB, id);
  openPanel("lib");
  renderLibTabs(/** @type {HTMLElement} */ (document.getElementById("libTabs")));
}

// ------------------------------------------------------------------ helpers
const toggleOpen = (key, on = !opened.has(key)) => {
  on ? opened.add(key) : opened.delete(key);
  localStorage.setItem(LS_OPEN, JSON.stringify([...opened]));
};
const folderOf = (name) => (name.includes("/") ? name.split("/")[0] : "");
const baseOf = (name) => name.split("/").pop() ?? name;
const join = (folder, base) => (folder ? `${folder}/${base}` : base);
export const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "");

/** "01-the-stakes" + meta → "01 · The Stakes" */
export function folderLabel(id) {
  const f = state.tree.folders.find((x) => x.id === id);
  const m = id.match(/^(\d+)-(.*)$/);
  const pretty = (s) => s.replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  const name = f?.name ?? pretty(m ? m[2] : id);
  return m ? `${m[1]} · ${name}` : name;
}
function folderColor(id) {
  const f = state.tree.folders.find((x) => x.id === id);
  const i = state.tree.folders.findIndex((x) => x.id === id);
  const key = f?.color ?? FOLDER_COLORS[Math.max(0, i) % FOLDER_COLORS.length];
  return COLORS[/** @type {keyof COLORS} */ (key)]?.[1] ?? COLORS.sand[1];
}
const folderIcon = (color) => h("span", {
  class: "ficon",
  html: `<svg width="18" height="14" viewBox="0 0 20 16"><path d="M1 3a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2z" fill="${color}" stroke="rgba(0,0,0,.45)" stroke-width="1.2"/></svg>`,
});

function notify(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

async function api(url, init) {
  const res = await fetch(url, { ...init, headers: { ...WRITE, ...init?.headers } });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).error ?? msg; } catch { /* not json */ }
    throw new Error(msg);
  }
  return res;
}

/** Run an action; show its error instead of throwing. */
async function attempt(fn) {
  try { await fn(); } catch (err) { notify(`✕ ${/** @type {Error} */ (err).message}`); console.error(err); }
}

async function refresh() {
  await listDiagrams();
  emit();
}

/** A name like base, base-2, base-3 … that is not taken. */
function freeName(folder, base) {
  const b = slug(base) || "diagram";
  for (let i = 1; ; i++) {
    const n = join(folder, i === 1 ? b : `${b}-${i}`);
    if (!state.diagrams.includes(n)) return n;
  }
}

/** Open a diagram (and a page of it). */
async function openDiagram(name, pageId) {
  if (name !== state.name) {
    await load(name);
    requestAnimationFrame(() => { fit(); emit(); });
  }
  if (pageId && pageId !== state.pageId) setPage(pageId);
}

// ------------------------------------------------------------------ actions
async function newFolder() {
  const label = prompt("New folder name:", "New folder")?.trim();
  if (!label) return;
  const nums = state.tree.folders.map((f) => Number(f.id.match(/^(\d+)-/)?.[1] ?? 0));
  const n = String(Math.max(0, ...nums) + 1).padStart(2, "0");
  const id = `${n}-${slug(label) || "folder"}`;
  await attempt(async () => {
    await api(`/api/folders/${id}`, { method: "PUT", body: JSON.stringify({ name: label }) });
    toggleOpen(`f:${id}`, true);
    await refresh();
  });
}

async function newDiagram(folder) {
  const base = prompt(`New diagram file name${folder ? ` in ${folderLabel(folder)}` : ""} (lowercase, dashes):`, "my-system")?.trim();
  if (!base) return;
  if (!NAME.test(base)) return notify("✕ use letters, digits, - and _ only");
  if (state.diagrams.includes(join(folder, base))) return notify(`✕ ${join(folder, base)}.json already exists`);
  if (folder) toggleOpen(`f:${folder}`, true);
  await attempt(() => createDiagram(join(folder, base)));
}

/** Move / rename a diagram file. */
async function moveDiagram(from, to) {
  if (from === to) return;
  if (state.diagrams.includes(to)) return notify(`✕ ${to}.json already exists`);
  await attempt(async () => {
    const active = from === state.name;
    if (active) await flushSave();
    await api("/api/move", { method: "POST", body: JSON.stringify({ from, to }) });
    if (opened.has(`d:${from}`)) { toggleOpen(`d:${from}`, false); toggleOpen(`d:${to}`, true); }
    if (folderOf(to)) toggleOpen(`f:${folderOf(to)}`, true);
    if (active) {
      state.name = to;
      const url = new URL(location.href);
      url.searchParams.set("d", to);
      history.replaceState(null, "", url);
    }
    await refresh();
    notify(`Moved to diagrams/${to}.json`);
  });
}

async function renameDiagram(name) {
  const base = prompt("Rename diagram file (lowercase, dashes):", baseOf(name))?.trim();
  if (!base || base === baseOf(name)) return;
  if (!NAME.test(base)) return notify("✕ use letters, digits, - and _ only");
  await moveDiagram(name, join(folderOf(name), base));
}

async function saveFolderMeta(id, patch) {
  const f = state.tree.folders.find((x) => x.id === id);
  await attempt(async () => {
    await api(`/api/folders/${id}`, { method: "PUT", body: JSON.stringify({ name: f?.name ?? undefined, color: f?.color ?? undefined, ...patch }) });
    await refresh();
  });
}

async function renameFolder(id) {
  const cur = state.tree.folders.find((x) => x.id === id)?.name ?? folderLabel(id).replace(/^\d+ · /, "");
  const name = prompt("Folder name:", cur)?.trim();
  if (name && name !== cur) await saveFolderMeta(id, { name });
}

async function deleteFolder(id) {
  if (state.diagrams.some((d) => folderOf(d) === id)) return notify("✕ move or delete its diagrams first");
  if (!confirm(`Delete the empty folder “${folderLabel(id)}”?`)) return;
  await attempt(async () => {
    await api(`/api/folders/${id}`, { method: "DELETE" });
    await refresh();
  });
}

// ---------- export ----------
async function readDoc(name) {
  if (name === state.name) return JSON.parse(JSON.stringify(state.doc));
  return (await api(`/api/diagrams/${name}`, { cache: "no-store" })).json();
}

/** The custom components some diagrams use, as { customComponents: {type: def} } — or {} when there are none. */
function customUsed(docs) {
  /** @type {Record<string, any>} */ const out = {};
  for (const doc of docs) for (const p of doc.pages ?? []) for (const n of p.nodes ?? []) {
    const def = registry.get(n.type)?.custom;
    if (def) out[n.type] = def;
  }
  return Object.keys(out).length ? { customComponents: out } : {};
}

async function exportDiagram(name) {
  await attempt(async () => {
    const doc = await readDoc(name);
    download(`${baseOf(name)}.json`, formatJSON({ ...doc, ...customUsed([doc]) }), "application/json");
  });
}

/** @param {string | null} folder  a folder id, "" = top-level diagrams only, null = everything */
async function exportBundle(folder) {
  await attempt(async () => {
    const names = state.diagrams.filter((d) => folder === null || folderOf(d) === folder);
    if (!names.length) throw new Error("nothing to export");
    const folders = state.tree.folders.filter((f) => folder === null || f.id === folder)
      .map((f) => ({ id: f.id, ...(f.name ? { name: f.name } : {}), ...(f.color ? { color: f.color } : {}) }));
    /** @type {Record<string, any>} */
    const diagrams = {};
    for (const n of names) diagrams[n] = await readDoc(n);
    const bundle = { isoStudio: "bundle", version: 1, exported: new Date().toISOString(), folders, ...customUsed(Object.values(diagrams)), diagrams };
    download(`${folder ? folder : "cubeprint-diagrams"}.iso.json`, JSON.stringify(bundle, null, 2) + "\n", "application/json");
    notify(`⇡ Exported ${names.length} diagram${names.length > 1 ? "s" : ""}`);
  });
}

// ---------- import ----------
/** @param {string} folder target folder ("" = top level, or keep the bundle's folders when `keepFolders`) */
function pickFiles(folder, keepFolders) {
  const input = h("input", { type: "file", accept: ".json,application/json", multiple: true, style: { display: "none" } });
  input.addEventListener("change", () => importFiles([.../** @type {HTMLInputElement} */ (input).files ?? []], folder, keepFolders));
  document.body.append(input);
  input.click();
  setTimeout(() => input.remove(), 60_000);
}

/**
 * Install the custom components that came with an import. One that already exists here with the
 * same content is reused; with different content the imported one gets a new name (my-x-2).
 * @param {any} list {type: def} @param {string[]} skipped
 * @returns {Promise<Map<string, string>>} imported type → type to use here
 */
async function importCustom(list, skipped) {
  const map = new Map();
  if (!list || typeof list !== "object") return map;
  for (const [type, raw] of Object.entries(list)) {
    const errs = validateCustom(raw, type);
    if (errs.length) { skipped.push(`${type} (${errs[0]})`); continue; }
    try {
      for (let i = 1; ; i++) {
        const name = i === 1 ? type : `${type.slice(0, 56)}-${i}`;
        const def = normalizeCustom({ ...raw, type: name });
        const here = registry.get(name)?.custom;
        if (here && JSON.stringify(normalizeCustom(here)) !== JSON.stringify(def)) continue;
        if (!here) await saveCustom(def, true);
        map.set(type, name);
        break;
      }
      await refreshCustom();
    } catch (err) { skipped.push(`${type} (${/** @type {Error} */ (err).message})`); }
  }
  return map;
}

/**
 * Import diagram files (a diagram .json, or an .iso.json bundle).
 * @param {File[]} files
 * @param {string} folder  where single diagrams go; bundles keep their own folders when keepFolders
 * @param {boolean} keepFolders
 */
export async function importFiles(files, folder, keepFolders) {
  /** @type {string[]} */ const added = [];
  /** @type {string[]} */ const skipped = [];
  for (const file of files) {
    let data;
    try { data = JSON.parse(await file.text()); } catch { skipped.push(`${file.name} (not JSON)`); continue; }
    /** @type {[string, string, any][]} */ const items = []; // [folder, base, doc]
    if (data?.isoStudio === "bundle" && data.diagrams && typeof data.diagrams === "object") {
      for (const [key, doc] of Object.entries(data.diagrams)) items.push([keepFolders ? folderOf(key) : folder, baseOf(key), doc]);
      if (keepFolders) for (const f of Array.isArray(data.folders) ? data.folders : []) {
        if (!f?.id || !NAME.test(f.id) || state.tree.folders.some((x) => x.id === f.id)) continue;
        await attempt(() => api(`/api/folders/${f.id}`, { method: "PUT", body: JSON.stringify({ name: f.name, color: f.color }) }));
      }
    } else items.push([folder, file.name.replace(/(\.iso)?\.json$/i, ""), data]);

    const renamed = await importCustom(data?.customComponents, skipped);
    for (const [fold, base, doc] of items) {
      if (!doc || typeof doc !== "object" || !Array.isArray(doc.pages)) { skipped.push(`${base} (no "pages")`); continue; }
      delete doc.customComponents; // installed above; the diagram file stays plain
      for (const p of doc.pages) for (const n of Array.isArray(p?.nodes) ? p.nodes : []) if (renamed.has(n?.type)) n.type = renamed.get(n.type);
      const target = freeName(fold && NAME.test(fold) ? fold : "", base);
      try {
        await api(`/api/diagrams/${target}?create=1`, { method: "PUT", body: formatJSON(doc) });
        state.diagrams.push(target); // so freeName() sees it before the refresh
        added.push(target);
        if (folderOf(target)) toggleOpen(`f:${folderOf(target)}`, true);
      } catch (err) { skipped.push(`${base} (${/** @type {Error} */ (err).message})`); }
    }
  }
  await refresh();
  if (added.length) await openDiagram(added[0]);
  notify(`⇣ Imported ${added.length} diagram${added.length === 1 ? "" : "s"}${skipped.length ? ` · skipped: ${skipped.join(", ")}` : ""}`);
}

// ------------------------------------------------------------------ menu
/** @type {HTMLElement | null} */ let menuEl = null;
function closeMenu() { menuEl?.remove(); menuEl = null; }
window.addEventListener("pointerdown", (e) => { if (menuEl && !menuEl.contains(/** @type {Node} */ (e.target))) closeMenu(); }, true);
window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

/** @param {MouseEvent} e @param {any[]} items  [label, fn] | "-" | HTMLElement */
export function openMenu(e, items) {
  e.preventDefault();
  e.stopPropagation();
  closeMenu();
  menuEl = h("div", { class: "menu", role: "menu" }, items.map((it) =>
    it === "-" ? h("hr") : it instanceof HTMLElement ? it
      : h("button", { role: "menuitem", class: it[2] ?? "", onclick: () => { closeMenu(); it[1](); } }, it[0])));
  document.body.append(menuEl);
  const r = menuEl.getBoundingClientRect();
  menuEl.style.left = `${Math.min(e.clientX, innerWidth - r.width - 8)}px`;
  menuEl.style.top = `${Math.min(e.clientY, innerHeight - r.height - 8)}px`;
}

const folderMenu = (e, id) => openMenu(e, [
  ["＋ New diagram here", () => newDiagram(id)],
  ["✎ Rename folder…", () => renameFolder(id)],
  h("div", { class: "swatches" }, FOLDER_COLORS.map((c) => h("button", {
    title: c, style: { background: COLORS[/** @type {keyof COLORS} */ (c)][1] },
    onclick: () => { closeMenu(); saveFolderMeta(id, { color: c }); },
  }))),
  "-",
  ["⇣ Import into this folder…", () => pickFiles(id, false)],
  ["⇡ Export folder (.iso.json)", () => exportBundle(id)],
  "-",
  ["🗑 Delete folder (if empty)", () => deleteFolder(id), "danger"],
]);

const diagramMenu = (e, name) => openMenu(e, [
  ["↗ Open", () => openDiagram(name)],
  ["✎ Rename file…", () => renameDiagram(name)],
  ...(folderOf(name) ? [["⤴ Move to top level", () => moveDiagram(name, join("", baseOf(name)))]] : []),
  ...state.tree.folders.filter((f) => f.id !== folderOf(name)).map((f) => [`→ Move to ${folderLabel(f.id)}`, () => moveDiagram(name, join(f.id, baseOf(name)))]),
  "-",
  ["⇡ Export diagram (.json)", () => exportDiagram(name)],
]);

// 20×20 stroke icons for the tree's tool buttons (drawn with currentColor).
const TOOL_ICONS = {
  folderPlus: '<path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h3.6l1.7 1.8H16a1.5 1.5 0 0 1 1.5 1.5v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M10 8.6v5M7.5 11.1h5"/>',
  filePlus: '<path d="M11.5 2.5H5.5A1.5 1.5 0 0 0 4 4v12a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 16V7z"/><path d="M11.5 2.5V7H16"/><path d="M10 9.5v5M7.5 12h5"/>',
  importExport: '<path d="M6.5 3v11M3.5 11l3 3 3-3"/><path d="M13.5 17V6M10.5 9l3-3 3 3"/>',
};

/** Icon button with a hover tooltip (name + description). */
const toolButton = (/** @type {keyof typeof TOOL_ICONS} */ icon, name, desc, onclick) =>
  h("button", { class: "tool-btn", "aria-label": name, "data-tip": name, "data-tip-desc": desc, onclick },
    h("span", { class: "tool-ico", html: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TOOL_ICONS[icon]}</svg>` }));

const headMenu = (e) => openMenu(e, [
  ["⇣ Import diagrams / bundle…", () => pickFiles("", true)],
  "-",
  ["⇡ Export everything (.iso.json)", () => exportBundle(null)],
  ["⇡ Export current diagram (.json)", () => exportDiagram(state.name)],
]);

// ------------------------------------------------------------------ drag & drop
/** Make `el` accept dragged diagrams (move) and dropped .json files (import) into `folder`. */
function dropZone(el, folder) {
  const accepts = (e) => e.dataTransfer?.types.includes("text/iso-diagram") || e.dataTransfer?.types.includes("Files");
  el.addEventListener("dragover", (e) => {
    if (!accepts(e)) return;
    e.preventDefault();
    e.stopPropagation();
    el.classList.add("drop");
  });
  el.addEventListener("dragleave", (e) => { if (!el.contains(/** @type {Node} */ (e.relatedTarget))) el.classList.remove("drop"); });
  el.addEventListener("drop", (e) => {
    el.classList.remove("drop");
    if (!accepts(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const name = e.dataTransfer?.getData("text/iso-diagram");
    if (name) return moveDiagram(name, join(folder, baseOf(name)));
    const files = [...(e.dataTransfer?.files ?? [])].filter((f) => /\.json$/i.test(f.name));
    if (files.length) importFiles(files, folder, !folder);
  });
}

// ------------------------------------------------------------------ tree
/** @param {HTMLElement} root */
export function renderTree(root) {
  treeRoot = root;
  const q = query.toLowerCase();
  const info = (name) => (name === state.name
    ? { title: state.doc?.title ?? name, pages: state.doc?.pages.map((p) => ({ id: p.id, name: p.name ?? p.id })) ?? [] }
    : state.tree.diagrams.find((d) => d.name === name) ?? { title: name, pages: [] });
  const match = (name) => !q || `${name} ${info(name).title}`.toLowerCase().includes(q);
  const topLevel = state.diagrams.filter((d) => !folderOf(d) && match(d));
  const activeFolder = folderOf(state.name);

  const diagramRow = (name) => {
    const { title, pages } = info(name);
    const open = opened.has(`d:${name}`);
    const active = name === state.name;
    const row = h("div", {
      class: `row doc${open ? " open" : ""}${active ? " active" : ""}`, draggable: "true",
      title: `${title}\ndiagrams/${name}.json`,
      onclick: (e) => {
        if (/** @type {Element} */ (e.target).closest(".chev")) { toggleOpen(`d:${name}`); return renderTree(root); }
        openDiagram(name);
      },
      oncontextmenu: (e) => diagramMenu(e, name),
      ondragstart: (e) => { e.dataTransfer.setData("text/iso-diagram", name); e.dataTransfer.effectAllowed = "move"; },
    },
      h("span", { class: "chev" }, "▶"),
      h("span", { class: "dicon" }),
      h("span", { class: "nm" }, baseOf(name)),
      h("span", { class: "cnt" }, `${pages.length}p`),
      h("button", { class: "more", title: "More…", onclick: (e) => diagramMenu(e, name) }, "⋯"));
    return [row, open ? h("div", { class: "pagelist" }, pages.map((p) => h("div", {
      class: `pg${active && p.id === state.pageId ? " on" : ""}`, onclick: () => openDiagram(name, p.id),
    }, p.name))) : null];
  };

  const folders = state.tree.folders.map((f) => {
    const docs = state.diagrams.filter((d) => folderOf(d) === f.id && match(d));
    if (q && !docs.length && !folderLabel(f.id).toLowerCase().includes(q)) return null;
    const open = opened.has(`f:${f.id}`) || (!!q && docs.length > 0);
    const row = h("div", {
      class: `row folder${open ? " open" : ""}${f.id === activeFolder && !open ? " has-active" : ""}`,
      onclick: () => { toggleOpen(`f:${f.id}`); renderTree(root); },
      oncontextmenu: (e) => folderMenu(e, f.id),
    },
      h("span", { class: "chev" }, "▶"),
      folderIcon(folderColor(f.id)),
      h("span", { class: "nm" }, folderLabel(f.id)),
      h("span", { class: "cnt" }, state.diagrams.filter((d) => folderOf(d) === f.id).length),
      h("button", { class: "more", title: "New diagram here", onclick: (e) => { e.stopPropagation(); newDiagram(f.id); } }, "＋"),
      h("button", { class: "more", title: "More…", onclick: (e) => folderMenu(e, f.id) }, "⋯"));
    const box = h("div", { class: "fgroup" }, row,
      open ? h("div", { class: "kids" }, docs.length ? docs.map(diagramRow) : h("div", { class: "empty" }, "empty — drag a diagram here")) : null);
    dropZone(box, f.id);
    return box;
  });

  const top = h("div", { class: "toplevel" }, topLevel.map(diagramRow),
    h("div", { class: "drop-hint" }, "drop here → top level"));
  dropZone(top, "");

  render(root,
    h("div", { class: "tree-head" },
      h("h3", null, "Diagrams", h("span", null, `${state.diagrams.length}`)),
      h("div", { class: "tree-tools" },
        toolButton("folderPlus", "New folder", "Create a folder to group diagrams. Drag a diagram onto it to move it in.", newFolder),
        toolButton("filePlus", "New diagram", "Create an empty diagram at the top level. To add one inside a folder, use the ＋ on that folder's row.", () => newDiagram("")),
        toolButton("importExport", "Import / Export", "Import a diagram or bundle (.json), or export the current diagram or everything.", headMenu))),
    h("input", {
      placeholder: "⌕ Search diagrams…", value: query, "data-bind": "tree-search",
      oninput: (e) => { query = e.target.value; renderTree(root); },
    }),
    h("div", { class: "tree-scroll" }, folders, top,
      !state.diagrams.length ? h("div", { class: "muted" }, "No diagrams yet — use New diagram or Import / Export above.") : null),
    h("div", { class: "tree-foot" }, "drag ⇢ folder to move · right-click for more · hold ", h("kbd", null, "⌥"), " for components"),
  );
}

/** Re-render the tree if it is mounted (used after state changes). */
export const rerenderTree = () => treeRoot && renderTree(treeRoot);
