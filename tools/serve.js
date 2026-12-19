// Local dev server for Iso Studio. Zero dependencies.
//   node tools/serve.js [port]
//
// - Serves the project folder (127.0.0.1 only).
// - GET  /api/components          → ["database.js", ...]   (components/*.js, files starting with _ are skipped)
// - GET  /api/diagrams            → ["chat-system", ...]
// - GET  /api/diagrams/:name      → diagrams/:name.json
// - PUT  /api/diagrams/:name      → writes diagrams/:name.json (body = JSON text)
// - GET  /api/events              → Server-Sent Events: {"kind": "diagrams"|"components"|"app", "file": "..."}
//   fired when files change on disk (e.g. an AI agent edited them), so the editor reloads.
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || process.argv[2] || 5173);
const HOST = "127.0.0.1";
const NAME = /^[a-z0-9][a-z0-9-_]*$/i;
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

const send = (res, code, body, type = "application/json; charset=utf-8") => {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
};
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

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
    const p = decodeURIComponent(url.pathname);

    if (p === "/api/components") return json(res, 200, await listDir("components", ".js"));
    if (p === "/api/diagrams") return json(res, 200, (await listDir("diagrams", ".json")).map((f) => f.slice(0, -5)));

    const m = p.match(/^\/api\/diagrams\/([^/]+)$/);
    if (m) {
      if (!NAME.test(m[1])) return json(res, 400, { error: "bad diagram name" });
      const file = path.join(ROOT, "diagrams", `${m[1]}.json`);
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
        lastWritten.set(file, body);
        await fsp.writeFile(file, body);
        return json(res, 200, { ok: true });
      }
      return json(res, 405, { error: "method not allowed" });
    }

    if (p === "/api/events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write(": connected\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }

    // static files
    const rel = p === "/" ? "/index.html" : p;
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep) || rel.includes("/.")) return send(res, 403, "forbidden", "text/plain");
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
for (const [dir, kind] of [["diagrams", "diagrams"], ["components", "components"], ["iso", "app"], ["editor", "app"]]) {
  const abs = path.join(ROOT, dir);
  fs.watch(abs, (_event, filename) => {
    if (!filename || filename.startsWith(".")) return;
    const key = `${dir}/${filename}`;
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

server.listen(PORT, HOST, () => console.log(`Iso Studio → http://${HOST}:${PORT}`));
