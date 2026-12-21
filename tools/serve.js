// Local dev server for Cubeprint. Zero dependencies.
//   node tools/serve.js [port]
//
// - Serves the project folder (127.0.0.1 only). Every PUT/POST/DELETE needs the header `X-Iso-Studio: 1`.
// - GET  /api/components          → ["database.js", ...]   (components/*.js, files starting with _ are skipped)
// - GET  /api/custom-components   → [{type, def} | {type, error}]   (custom-components/*.json, see iso/custom.js)
// - PUT  /api/custom-components/:type → checks and writes the file (400 if invalid); ?create=1 → 409 if it exists
// - DELETE /api/custom-components/:type → deletes the file
// - GET  /api/custom-components/:type/usage → ["chat-system", ...]   diagrams with a block of that type
// - GET  /api/diagrams            → ["chat-system", "01-the-stakes/mobile", ...]   (see tools/tree.js)
// - GET  /api/tree                → { folders: [{id, name, color}], diagrams: [{name, title, pages: [{id, name}]}] }
// - GET  /api/diagrams/:name      → diagrams/:name.json            (:name may be "folder/name")
// - PUT  /api/diagrams/:name      → writes diagrams/:name.json (body = JSON text); ?create=1 → 409 if it exists
// - PUT  /api/folders/:id         → creates diagrams/:id/ and writes _folder.json (body = {name, color})
// - DELETE /api/folders/:id       → removes an empty folder
// - POST /api/move                → {from, to}: renames / moves a diagram file (409 if `to` exists)
// - GET  /api/events              → Server-Sent Events: {"kind": "diagrams"|"components"|"app", "file": "..."}
//   fired when files change on disk (e.g. an AI agent edited them), so the editor reloads.
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NAME, FOLDER_COLORS, validName, listFolders, listDiagramFiles, listCustom } from "./tree.js";
import { CUSTOM_TYPE, validateCustom, normalizeCustom } from "../iso/custom.js";

// Real path (symlinks resolved), so the "inside the project" checks below compare like with like.
const ROOT = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const PORT = Number(process.env.PORT || process.argv[2] || 5173);
const HOST = "127.0.0.1";
const DIAGRAMS = path.join(ROOT, "diagrams");
/** The user's own components: plain data, git-ignored, so the folder may not exist yet. */
const CUSTOM = path.join(ROOT, "custom-components");
fs.mkdirSync(CUSTOM, { recursive: true });
const diagramFile = (name) => path.join(DIAGRAMS, `${name}.json`);
const exists = (f) => fsp.access(f).then(() => true, () => false);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".md": "text/markdown; charset=utf-8",
};

/** @type {Set<http.ServerResponse>} */
const clients = new Set();
/** Content we wrote ourselves, so the watcher does not echo our own saves back. */
const lastWritten = new Map();

// Sent with every response: no framing (clickjacking), no MIME sniffing, scripts only from this server.
// style-src needs 'unsafe-inline' for style="" attributes on SVG; img-src blob: for PNG/JPG/PDF export.
const SECURITY = {
  "content-security-policy": [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
  ].join("; "),
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
};
const send = (res, code, body, type = "application/json; charset=utf-8") => {
  res.writeHead(code, { ...SECURITY, "content-type": type, "cache-control": "no-store" });
  res.end(body);
};

/**
 * Refuse symlinks and anything whose real location is outside `base`, so a symlink committed to the
 * repo (e.g. diagrams/x.json → ~/.config/app.json) can't be read or overwritten through the editor.
 * Works for files that don't exist yet (checks the nearest existing parent).
 * @param {string} abs @param {string} base @returns {Promise<boolean>}
 */
async function safePath(abs, base) {
  const st = await fsp.lstat(abs).catch(() => null);
  if (st?.isSymbolicLink()) return false;
  let p = abs;
  for (;;) {
    const real = await fsp.realpath(p).catch(() => null);
    if (real) return real === base || real.startsWith(base + path.sep);
    const up = path.dirname(p);
    if (up === p) return false;
    p = up;
  }
}
const unsafe = (res) => json(res, 403, { error: "refusing a symlink or a path outside the project" });
const json = (res, code, obj) => send(res, code, JSON.stringify(obj));

const listDir = async (dir, ext) =>
  (await fsp.readdir(path.join(ROOT, dir)))
    .filter((f) => f.endsWith(ext) && !f.startsWith("_") && !f.startsWith("."))
    .sort();

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > 5e6) reject(new Error("body too large"));
      else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function broadcast(evt) {
  const data = `data: ${JSON.stringify(evt)}\n\n`;
  for (const c of clients) c.write(data);
}

// Other web pages open in the same browser must not reach this server:
// - Host must be a loopback name (blocks DNS rebinding, i.e. evil.com resolving to 127.0.0.1);
// - writes must carry the X-Iso-Studio header, which a cross-site page cannot send
//   without a CORS preflight this server never answers (blocks CSRF).
const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);
const READ = new Set(["GET", "HEAD"]);
/** @param {http.IncomingMessage} req */
function allowed(req) {
  const host = (req.headers.host ?? "").replace(/:\d+$/, "").toLowerCase();
  if (!LOOPBACK.has(host)) return false;
  const origin = req.headers.origin;
  if (origin && origin !== "null") {
    try { if (!LOOPBACK.has(new URL(origin).hostname.toLowerCase())) return false; } catch { return false; }
  }
  return READ.has(req.method ?? "GET") || req.headers["x-iso-studio"] === "1";
}

const server = http.createServer(async (req, res) => {
  try {
    if (!allowed(req)) return send(res, 403, "forbidden: Cubeprint only answers its own editor on localhost", "text/plain");
    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
    let p;
    try { p = decodeURIComponent(url.pathname); } catch { return send(res, 400, "bad URL", "text/plain"); }

    if (p === "/api/components") return json(res, 200, await listDir("components", ".js"));
    if (p === "/api/custom-components") return json(res, 200, await listCustom(CUSTOM));
    const c = p.match(/^\/api\/custom-components\/([^/]+)(\/usage)?$/);
    if (c) {
      const type = c[1];
      if (!CUSTOM_TYPE.test(type)) return json(res, 400, { error: "bad component name" });
      const file = path.join(CUSTOM, `${type}.json`);
      if (!(await safePath(file, CUSTOM))) return unsafe(res);
      if (c[2]) {
        const used = [];
        for (const d of await listDiagramFiles(DIAGRAMS)) {
          let doc;
          try { doc = JSON.parse(await fsp.readFile(d.file, "utf8")); } catch { continue; }
          if (Array.isArray(doc?.pages) && doc.pages.some((q) => Array.isArray(q?.nodes) && q.nodes.some((n) => n?.type === type))) used.push(d.name);
        }
        return json(res, 200, used);
      }
      if (req.method === "PUT") {
        let def;
        try { def = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "invalid JSON" }); }
        const errs = validateCustom(def, type);
        if (errs.length) return json(res, 400, { error: errs.join("; ") });
        await fsp.mkdir(CUSTOM, { recursive: true });
        try {
          await fsp.writeFile(file, JSON.stringify(normalizeCustom(def), null, 2) + "\n", { flag: url.searchParams.has("create") ? "wx" : "w" });
        } catch (err) {
          if (err?.code === "EEXIST") return json(res, 409, { error: `${type}.json already exists` });
          throw err;
        }
        return json(res, 200, { ok: true });
      }
      if (req.method === "DELETE") {
        if (!(await exists(file))) return json(res, 404, { error: "not found" });
        await fsp.unlink(file);
        return json(res, 200, { ok: true });
      }
      return json(res, 405, { error: "method not allowed" });
    }
    if (p === "/api/diagrams") return json(res, 200, (await listDiagramFiles(DIAGRAMS)).map((d) => d.name));

    if (p === "/api/tree") {
      const diagrams = [];
      for (const d of await listDiagramFiles(DIAGRAMS)) {
        let doc = {};
        try { doc = JSON.parse(await fsp.readFile(d.file, "utf8")); } catch { /* broken file: still listed */ }
        const pages = Array.isArray(doc.pages) ? doc.pages.map((q) => ({ id: String(q?.id ?? ""), name: String(q?.name ?? q?.id ?? "") })) : [];
        diagrams.push({ name: d.name, title: typeof doc.title === "string" ? doc.title : d.name, pages });
      }
      return json(res, 200, { folders: await listFolders(DIAGRAMS), diagrams });
    }

    if (p === "/api/move" && req.method === "POST") {
      const { from, to } = JSON.parse(await readBody(req));
      if (!validName(from) || !validName(to)) return json(res, 400, { error: "bad diagram name" });
      if (!(await safePath(diagramFile(from), DIAGRAMS)) || !(await safePath(diagramFile(to), DIAGRAMS))) return unsafe(res);
      if (!(await exists(diagramFile(from)))) return json(res, 404, { error: "not found" });
      if (await exists(diagramFile(to))) return json(res, 409, { error: `${to}.json already exists` });
      await fsp.mkdir(path.dirname(diagramFile(to)), { recursive: true });
      await fsp.rename(diagramFile(from), diagramFile(to));
      return json(res, 200, { ok: true });
    }

    const f = p.match(/^\/api\/folders\/([^/]+)$/);
    if (f) {
      if (!NAME.test(f[1])) return json(res, 400, { error: "bad folder name" });
      const dir = path.join(DIAGRAMS, f[1]);
      if (!(await safePath(dir, DIAGRAMS))) return unsafe(res);
      if (req.method === "PUT") {
        const meta = JSON.parse((await readBody(req)) || "{}");
        const out = {};
        if (typeof meta.name === "string" && meta.name.trim()) out.name = meta.name.trim();
        if (FOLDER_COLORS.includes(meta.color)) out.color = meta.color;
        await fsp.mkdir(dir, { recursive: true });
        await fsp.writeFile(path.join(dir, "_folder.json"), JSON.stringify(out, null, 2) + "\n");
        return json(res, 200, { ok: true });
      }
      if (req.method === "DELETE") {
        const left = (await fsp.readdir(dir).catch(() => [])).filter((x) => x !== "_folder.json" && x !== ".DS_Store");
        if (left.length) return json(res, 409, { error: "folder is not empty" });
        await fsp.rm(dir, { recursive: true, force: true });
        return json(res, 200, { ok: true });
      }
      return json(res, 405, { error: "method not allowed" });
    }

    const m = p.match(/^\/api\/diagrams\/(.+)$/);
    if (m) {
      if (!validName(m[1])) return json(res, 400, { error: "bad diagram name" });
      const file = diagramFile(m[1]);
      if (!(await safePath(file, DIAGRAMS))) return unsafe(res);
      if (req.method === "GET") {
        try {
          return send(res, 200, await fsp.readFile(file, "utf8"));
        } catch {
          return json(res, 404, { error: "not found" });
        }
      }
      if (req.method === "PUT") {
        const body = await readBody(req);
        JSON.parse(body); // refuse to write broken JSON
        if (url.searchParams.has("create") && (await exists(file))) return json(res, 409, { error: `${m[1]}.json already exists` });
        await fsp.mkdir(path.dirname(file), { recursive: true });
        lastWritten.set(file, body);
        await fsp.writeFile(file, body);
        return json(res, 200, { ok: true });
      }
      return json(res, 405, { error: "method not allowed" });
    }

    if (p === "/api/events") {
      res.writeHead(200, { ...SECURITY, "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write(": connected\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }

    // static files
    const rel = p === "/" ? "/index.html" : p;
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || rel.includes("/.")) return send(res, 403, "forbidden", "text/plain");
    if (!(await exists(file))) return send(res, 404, "not found", "text/plain");
    if (!(await safePath(file, ROOT))) return send(res, 403, "forbidden", "text/plain");
    const data = await fsp.readFile(file);
    send(res, 200, data, MIME[path.extname(file)] ?? "application/octet-stream");
  } catch (err) {
    if (err?.code === "ENOENT" || err?.code === "EISDIR") send(res, 404, "not found", "text/plain");
    else {
      console.error(err);
      send(res, 500, String(err?.message ?? err), "text/plain");
    }
  }
});

// keep SSE connections alive
setInterval(() => {
  for (const c of clients) c.write(": ping\n\n");
}, 25000).unref();

// watch folders → tell the editor what changed
const timers = new Map();
for (const [dir, kind] of [["diagrams", "diagrams"], ["components", "components"], ["custom-components", "components"], ["iso", "app"], ["editor", "app"]]) {
  const abs = path.join(ROOT, dir);
  // diagrams/ has folders: watch it recursively (filename is then "folder/file.json")
  fs.watch(abs, { recursive: dir === "diagrams" || dir === "editor" }, (_event, filename) => {
    if (!filename || path.basename(filename).startsWith(".")) return;
    const key = `${dir}/${filename.split(path.sep).join("/")}`;
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(async () => {
      const file = path.join(abs, filename);
      if (kind === "diagrams") {
        const now = await fsp.readFile(file, "utf8").catch(() => null);
        if (now !== null && now === lastWritten.get(file)) return; // our own save
      }
      broadcast({ kind, file: key });
      console.log(`changed: ${key}`);
    }, 80));
  });
}
fs.watch(path.join(ROOT, "index.html"), () => broadcast({ kind: "app", file: "index.html" }));

server.listen(PORT, HOST, () => console.log(`Cubeprint → http://${HOST}:${PORT}`));
