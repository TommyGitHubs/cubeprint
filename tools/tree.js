// Diagram files on disk, shared by serve.js and validate.js.
//
//   diagrams/
//     chat-system.json            → name "chat-system"            (top level)
//     01-the-stakes/
//       _folder.json              → { "name": "The Stakes", "color": "sand" }  (optional)
//       mobile.json               → name "01-the-stakes/mobile"
//
// One level of folders. Every path segment matches NAME; files/folders starting with _ or . are skipped,
// and so are symlinks (Dirent.isFile/isDirectory are false for them) — see safePath in serve.js.
import fs from "node:fs/promises";
import path from "node:path";
import { validateCustom } from "../iso/custom.js";

export const NAME = /^[a-z0-9][a-z0-9-_]*$/i;
/** Folder icon colors (same keys as block colors in iso/tokens.js). */
export const FOLDER_COLORS = ["blue", "orange", "green", "purple", "yellow", "red", "sand", "ink"];

const visible = (f) => !f.startsWith("_") && !f.startsWith(".");

/** "folder/name" or "name" → is it a valid diagram name? */
export const validName = (n) => typeof n === "string" && /^[^/]+(\/[^/]+)?$/.test(n) && n.split("/").every((s) => NAME.test(s));

/** @param {string} dir diagrams/ folder */
export async function listFolders(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || !visible(e.name) || !NAME.test(e.name)) continue;
    let meta = {};
    try { meta = JSON.parse(await fs.readFile(path.join(dir, e.name, "_folder.json"), "utf8")); } catch { /* no meta */ }
    out.push({ id: e.name, name: typeof meta.name === "string" && meta.name ? meta.name : null, color: FOLDER_COLORS.includes(meta.color) ? meta.color : null });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** Every diagram: { name, file } sorted, top-level ones first. @param {string} dir */
export async function listDiagramFiles(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    if (!visible(e.name)) continue;
    if (e.isFile() && e.name.endsWith(".json") && NAME.test(e.name.slice(0, -5))) out.push({ name: e.name.slice(0, -5), file: path.join(dir, e.name) });
    else if (e.isDirectory() && NAME.test(e.name)) {
      for (const f of await fs.readdir(path.join(dir, e.name), { withFileTypes: true })) {
        if (f.isFile() && visible(f.name) && f.name.endsWith(".json") && NAME.test(f.name.slice(0, -5))) out.push({ name: `${e.name}/${f.name.slice(0, -5)}`, file: path.join(dir, e.name, f.name) });
      }
    }
  }
  return out.sort((a, b) => (a.name.includes("/") ? 1 : 0) - (b.name.includes("/") ? 1 : 0) || a.name.localeCompare(b.name));
}

/**
 * Every custom-components/*.json, parsed and checked. The folder is git-ignored, so it may not exist.
 * @param {string} dir @returns {Promise<{type: string, def?: any, error?: string}[]>}
 */
export async function listCustom(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!e.isFile() || !visible(e.name) || !e.name.endsWith(".json")) continue;
    const type = e.name.slice(0, -5);
    try {
      const def = JSON.parse(await fs.readFile(path.join(dir, e.name), "utf8"));
      const errs = validateCustom(def, type);
      out.push(errs.length ? { type, error: errs.join("; ") } : { type, def });
    } catch (err) {
      out.push({ type, error: `invalid JSON: ${err.message}` });
    }
  }
  return out.sort((a, b) => a.type.localeCompare(b.type));
}

/**
 * Every symlink under `dir` (recursive, skipping dot-folders). Symlinks are refused by the server
 * and reported by validate, because one committed to git could point at a file outside the repo.
 * @param {string} dir @returns {Promise<string[]>}
 */
export async function findSymlinks(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) out.push(p);
    else if (e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules") out.push(...(await findSymlinks(p)));
  }
  return out;
}
