// @ts-check
// Every block type by name: built-in ones (components/*.js, except _*.js) and the user's own
// (custom-components/*.json, plain data → iso/custom.js).
// Reloaded automatically when a component file changes on disk.
import { toComponent, validateCustom } from "../iso/custom.js";

/** @typedef {import("../iso/schema.js").ComponentDef} ComponentDef */

/** One source of components. @typedef {{defs: Map<string, ComponentDef>, failures: Map<string, string>}} Source  failures: file → error message */
/** @returns {Source} */
const empty = () => ({ defs: new Map(), failures: new Map() });
let builtin = empty();
let custom = empty();
let version = 0;

export const registry = {
  /** @param {string} type */
  get: (type) => builtin.defs.get(type) ?? custom.defs.get(type),
  all: () => [...builtin.defs.values(), ...custom.defs.values()],
  types: () => [...builtin.defs.keys(), ...custom.defs.keys()],
  failures: () => [...builtin.failures.entries(), ...custom.failures.entries()],
  /** Changes on every (re)load; panels use it to know when to redraw. */
  version: () => version,

  /** (Re)load everything. */
  load: () => Promise.all([loadBuiltin(), registry.loadCustom()]),

  /** (Re)load only custom-components/*.json. */
  async loadCustom() {
    const next = empty();
    const res = await fetch("/api/custom-components", { cache: "no-store" });
    /** @type {{type: string, def?: any, error?: string}[]} */ let list = [];
    if (res.ok) list = await res.json();
    else next.failures.set("custom-components/", "not loaded — restart the server (npm run dev)");
    for (const { type, def, error } of list) {
      const errs = error ? [error] : validateCustom(def, type);
      if (errs.length) next.failures.set(`custom-components/${type}.json`, errs.join("; "));
      else next.defs.set(type, toComponent(def));
    }
    custom = next;
    version++;
  },
};

/** Cache-busted so edits on disk show up. */
async function loadBuiltin() {
  const files = /** @type {string[]} */ (await (await fetch("/api/components", { cache: "no-store" })).json());
  const v = Date.now();
  const next = empty();
  await Promise.all(
    files.map(async (f) => {
      try {
        const mod = await import(`/components/${f}?v=${v}`);
        const c = /** @type {ComponentDef} */ (mod.default);
        if (!c || typeof c.render !== "function" || typeof c.type !== "string") throw new Error("export default { type, name, category, render }");
        next.defs.set(c.type, c);
      } catch (err) {
        next.failures.set(`components/${f}`, /** @type {Error} */ (err).message);
        console.error(`components/${f}:`, err);
      }
    }),
  );
  builtin = next;
  version++;
}

/** The file a component comes from. @param {ComponentDef} def */
export const fileOf = (def) => (def.custom ? `custom-components/${def.type}.json` : `components/${def.type}.js`);

/** Human name for an id on a page: node label (or its component default), label text, region label, or the id. */
export function displayName(page, id) {
  const n = page.nodes.find((x) => x.id === id);
  if (n) return (n.label ?? registry.get(n.type)?.defaults?.label ?? id).replace(/\n/g, " ");
  return page.labels?.find((l) => l.id === id)?.text ?? page.regions?.find((r) => r.id === id)?.label ?? id;
}
