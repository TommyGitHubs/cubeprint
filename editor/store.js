// @ts-check
// Single source of truth for the editor. Every change to the diagram goes
// through mutate(), which records undo history and saves the file.
import { formatJSON } from "../iso/format.js";
import { validateDiagram } from "../iso/schema.js";
import { registry } from "./registry.js";

/** Header every write request carries; tools/serve.js refuses writes without it (CSRF guard). */
export const WRITE = { "x-iso-studio": "1" };

/** @typedef {import("../iso/schema.js").Diagram} Diagram */
/** @typedef {import("../iso/schema.js").Page} Page */
/** @typedef {{kind: "node"|"link"|"label"|"region", id: string} | null} Selection */

export const state = {
  /** diagram file name (diagrams/<name>.json); may be "folder/name" */
  name: "",
  /** @type {Diagram} */
  doc: /** @type {any} */ (null),
  pageId: "",
  /** @type {Selection} */
  sel: null,
  /** "design" | "present" */
  mode: "design",
  /** -1 = show everything; otherwise the step being previewed / presented */
  step: -1,
  /** select | hand | connect | region | text */
  tool: "select",
  view: { x: 0, y: 0, k: 1 },
  /** @type {string|null} first node picked by the connect tool */
  connectFrom: null,
  paused: false,
  /** "saved" | "saving" | "unsaved" | "error" | "reloaded" */
  saveState: "saved",
  /** @type {string[]} */
  errors: [],
  /** @type {string[]} */
  diagrams: [],
  /** @type {{folders: {id: string, name: string|null, color: string|null}[], diagrams: {name: string, title: string, pages: {id: string, name: string}[]}[]}} */
  tree: { folders: [], diagrams: [] },
  /** right panel tab */
  tab: "inspect",
};

// ---------- change notification ----------
/** @type {Set<() => void>} */
const listeners = new Set();
let queued = false;
/** @param {() => void} fn */
export const subscribe = (fn) => listeners.add(fn);
/** Re-render everything on the next frame. */
export function emit() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    for (const fn of listeners) fn();
  });
}

/** @returns {Page} */
export function page() {
  return state.doc.pages.find((p) => p.id === state.pageId) ?? state.doc.pages[0];
}

/** Find what the selection points to on the current page. */
export function selected() {
  const s = state.sel;
  if (!s) return null;
  const p = page();
  if (s.kind === "node") return p.nodes.find((n) => n.id === s.id) ?? null;
  if (s.kind === "label") return p.labels?.find((n) => n.id === s.id) ?? null;
  if (s.kind === "region") return p.regions?.find((n) => n.id === s.id) ?? null;
  if (s.kind === "link") return p.links?.find((l) => (l.id ?? `${l.from}->${l.to}`) === s.id) ?? null;
  return null;
}

// ---------- history ----------
/** @type {string[]} */ const undoStack = [];
/** @type {string[]} */ let redoStack = [];
let lastKey = "";
let lastTime = 0;

/**
 * Change the diagram. `fn` edits doc/page in place.
 * @param {(doc: Diagram, page: Page) => void} fn
 * @param {string} [mergeKey] consecutive edits with the same key within 800 ms become one undo step (drags, typing)
 */
export function mutate(fn, mergeKey) {
  const before = JSON.stringify(state.doc);
  fn(state.doc, page());
  if (JSON.stringify(state.doc) === before) return;
  const now = Date.now();
  if (!(mergeKey && mergeKey === lastKey && now - lastTime < 800)) {
    undoStack.push(before);
    if (undoStack.length > 200) undoStack.shift();
  }
  lastKey = mergeKey ?? "";
  lastTime = now;
  redoStack = [];
  changed();
}

export function undo() {
  const prev = undoStack.pop();
  if (!prev) return;
  redoStack.push(JSON.stringify(state.doc));
  state.doc = JSON.parse(prev);
  lastKey = "";
  fixRefs();
  changed();
}

export function redo() {
  const next = redoStack.pop();
  if (!next) return;
  undoStack.push(JSON.stringify(state.doc));
  state.doc = JSON.parse(next);
  lastKey = "";
  fixRefs();
  changed();
}

export const canUndo = () => undoStack.length > 0;
export const canRedo = () => redoStack.length > 0;

/** Keep page / selection / step pointing at things that exist. */
function fixRefs() {
  if (!state.doc.pages.some((p) => p.id === state.pageId)) state.pageId = state.doc.pages[0]?.id ?? "";
  if (state.sel && !selected()) state.sel = null;
  if (state.step >= (page().steps?.length ?? 0)) state.step = -1;
}

function changed() {
  revalidate();
  scheduleSave();
  emit();
}

export function revalidate() {
  state.errors = state.doc ? validateDiagram(state.doc, registry.types()) : [];
}

// ---------- load / save ----------
let saveTimer = 0;
function scheduleSave() {
  state.saveState = "unsaved";
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(save, 350);
}

export async function save() {
  clearTimeout(saveTimer);
  state.saveState = "saving";
  emit();
  try {
    const res = await fetch(`/api/diagrams/${state.name}`, { method: "PUT", headers: WRITE, body: formatJSON(state.doc) });
    if (!res.ok) throw new Error(await res.text());
    state.saveState = "saved";
  } catch (err) {
    console.error(err);
    state.saveState = "error";
  }
  emit();
}

/**
 * Load (or reload) a diagram from disk.
 * @param {string} name
 * @param {{external?: boolean}} [o] external = the file changed on disk; keep the old version in undo.
 */
export async function load(name, o = {}) {
  if (!o.external && name !== state.name) await flushSave();
  const res = await fetch(`/api/diagrams/${name}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`diagram "${name}" not found`);
  const text = await res.text();
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (err) {
    state.saveState = "error";
    state.errors = [`diagrams/${name}.json: invalid JSON — ${/** @type {Error} */ (err).message}`];
    emit();
    return;
  }
  if (o.external && state.doc && name === state.name) {
    if (JSON.stringify(doc) === JSON.stringify(state.doc)) return;
    undoStack.push(JSON.stringify(state.doc));
    redoStack = [];
    state.saveState = "reloaded";
  } else {
    undoStack.length = 0;
    redoStack = [];
    state.saveState = "saved";
    state.sel = null;
    state.step = -1;
  }
  state.name = name;
  state.doc = doc;
  if (!Array.isArray(doc.pages)) doc.pages = [];
  if (!doc.pages.length) doc.pages.push({ id: "page-1", name: "Page 1", nodes: [] });
  fixRefs();
  revalidate();
  const url = new URL(location.href);
  url.searchParams.set("d", name);
  url.searchParams.set("p", state.pageId);
  history.replaceState(null, "", url);
  emit();
}

/** Write any pending edit now (before switching or moving the file). */
export async function flushSave() {
  if (state.saveState === "unsaved" && state.doc) await save();
}

export async function listDiagrams() {
  state.tree = await (await fetch("/api/tree", { cache: "no-store" })).json();
  state.diagrams = state.tree.diagrams.map((d) => d.name);
  return state.diagrams;
}

/** @param {string} name "name" or "folder/name" */
export async function createDiagram(name) {
  const base = name.split("/").pop() ?? name;
  /** @type {Diagram} */
  const doc = { title: base.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase()), pages: [{ id: "page-1", name: "Page 1", nodes: [] }] };
  const res = await fetch(`/api/diagrams/${name}?create=1`, { method: "PUT", headers: WRITE, body: formatJSON(doc) });
  if (!res.ok) throw new Error(await res.text());
  await listDiagrams();
  await load(name);
}

/** @param {string} id */
export function setPage(id) {
  state.pageId = id;
  state.sel = null;
  state.step = state.mode === "present" ? 0 : -1;
  state.connectFrom = null;
  const url = new URL(location.href);
  url.searchParams.set("p", id);
  history.replaceState(null, "", url);
  emit();
}

/** A new id like "service-2" that is unused on the page. */
export function freshId(base) {
  const p = page();
  const used = new Set([...p.nodes, ...(p.labels ?? []), ...(p.regions ?? [])].map((x) => x.id));
  const b = base.toLowerCase().replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "item";
  if (!used.has(b)) return b;
  for (let i = 2; ; i++) if (!used.has(`${b}-${i}`)) return `${b}-${i}`;
}
