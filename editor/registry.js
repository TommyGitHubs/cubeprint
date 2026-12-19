// @ts-check
// Loads every components/*.js (except _*.js) and keeps them by type.
// Reloaded automatically when a component file changes on disk.

/** @typedef {import("../iso/schema.js").ComponentDef} ComponentDef */

/** @type {Map<string, ComponentDef>} */
const byType = new Map();
/** @type {Map<string, string>} file → error message */
const failures = new Map();

export const registry = {
  /** @param {string} type */
  get: (type) => byType.get(type),
  all: () => [...byType.values()],
  types: () => [...byType.keys()],
  failures: () => [...failures.entries()],

  /** (Re)load all component modules. Cache-busted so edits on disk show up. */
  async load() {
    const files = /** @type {string[]} */ (await (await fetch("/api/components", { cache: "no-store" })).json());
    const v = Date.now();
    byType.clear();
    failures.clear();
    await Promise.all(
      files.map(async (f) => {
        try {
          const mod = await import(`/components/${f}?v=${v}`);
          const c = /** @type {ComponentDef} */ (mod.default);
          if (!c || typeof c.render !== "function" || typeof c.type !== "string") throw new Error("export default { type, name, category, render }");
          byType.set(c.type, c);
        } catch (err) {
          failures.set(f, /** @type {Error} */ (err).message);
          console.error(`components/${f}:`, err);
        }
      }),
    );
  },
};

/** Human name for an id on a page: node label (or its component default), label text, region label, or the id. */
export function displayName(page, id) {
  const n = page.nodes.find((x) => x.id === id);
  if (n) return (n.label ?? byType.get(n.type)?.defaults?.label ?? id).replace(/\n/g, " ");
  return page.labels?.find((l) => l.id === id)?.text ?? page.regions?.find((r) => r.id === id)?.label ?? id;
}
