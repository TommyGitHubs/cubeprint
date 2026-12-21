// Validate diagrams, components and custom components without opening the browser.
//   node tools/validate.js                     → every diagrams/**/*.json (one folder level) + every component
//   node tools/validate.js diagrams/foo.json   → just that file
// Exit code 1 when anything is wrong. Use --format to also rewrite files in the canonical layout.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateDiagram } from "../iso/schema.js";
import { formatJSON } from "../iso/format.js";
import { listDiagramFiles, listFolders, listCustom, findSymlinks, FOLDER_COLORS } from "./tree.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const doFormat = args.includes("--format");
const files = args.filter((a) => !a.startsWith("--"));
let bad = 0;

// ---- symlinks: refused by the server (could point outside the repo), so never commit one ----
const links = await findSymlinks(ROOT);
for (const l of links) {
  bad++;
  console.log(`✗ ${path.relative(ROOT, l)}\n    is a symlink → ${await fs.readlink(l)} — replace it with a real file`);
}
const isLink = new Set(links);

// ---- components ----
const types = [];
const compFiles = (await fs.readdir(path.join(ROOT, "components")))
  .filter((f) => f.endsWith(".js") && !f.startsWith("_") && !isLink.has(path.join(ROOT, "components", f)));
for (const f of compFiles) {
  const want = f.slice(0, -3);
  try {
    const mod = await import(pathToFileURL(path.join(ROOT, "components", f)).href);
    const c = mod.default;
    const errs = [];
    if (!c || typeof c !== "object") errs.push("must `export default { ... }`");
    else {
      if (c.type !== want) errs.push(`type is "${c.type}" but the file name says "${want}"`);
      if (typeof c.name !== "string") errs.push("name must be a string");
      if (typeof c.category !== "string") errs.push("category must be a string");
      if (typeof c.render !== "function") errs.push("render(g, node) must be a function");
    }
    if (errs.length) {
      bad++;
      console.log(`✗ components/${f}`);
      errs.forEach((e) => console.log(`    ${e}`));
    } else types.push(c.type);
  } catch (err) {
    bad++;
    console.log(`✗ components/${f}\n    failed to import: ${err.message}`);
  }
}
console.log(`✓ ${types.length} components: ${types.join(", ")}`);

// ---- custom components (git-ignored data files, see iso/custom.js) ----
const custom = await listCustom(path.join(ROOT, "custom-components"));
for (const c of custom) {
  if (!c.error) continue;
  bad++;
  console.log(`✗ custom-components/${c.type}.json\n    ${c.error}`);
}
const customTypes = custom.filter((c) => !c.error).map((c) => c.type);
if (customTypes.length) console.log(`✓ ${customTypes.length} custom components: ${customTypes.join(", ")}`);
types.push(...customTypes);

// ---- diagrams ----
const targets = files.length
  ? files.map((f) => path.resolve(f))
  : (await listDiagramFiles(path.join(ROOT, "diagrams"))).map((d) => d.file);

// folder metadata (diagrams/<folder>/_folder.json) is optional; when present it must parse
if (!files.length) for (const f of await listFolders(path.join(ROOT, "diagrams"))) {
  const meta = path.join(ROOT, "diagrams", f.id, "_folder.json");
  const text = await fs.readFile(meta, "utf8").catch(() => null);
  if (text === null) continue;
  try {
    const m = JSON.parse(text);
    if (m.color !== undefined && !FOLDER_COLORS.includes(m.color)) throw new Error(`color must be one of ${FOLDER_COLORS.join(" ")}`);
  } catch (err) {
    bad++;
    console.log(`✗ diagrams/${f.id}/_folder.json\n    ${err.message}`);
  }
}

for (const file of targets) {
  const rel = path.relative(ROOT, file);
  let doc;
  try {
    doc = JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    bad++;
    console.log(`✗ ${rel}\n    invalid JSON: ${err.message}`);
    continue;
  }
  const errs = validateDiagram(doc, types);
  if (errs.length) {
    bad++;
    console.log(`✗ ${rel}`);
    errs.forEach((e) => console.log(`    ${e}`));
  } else {
    const pages = doc.pages.length;
    const nodes = doc.pages.reduce((n, p) => n + p.nodes.length, 0);
    console.log(`✓ ${rel} (${pages} pages, ${nodes} nodes)`);
    if (doFormat) await fs.writeFile(file, formatJSON(doc));
  }
}
process.exit(bad ? 1 : 0);
