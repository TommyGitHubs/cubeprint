# Cubeprint — guide for AI agents

Isometric system-design diagrams, in the style of a hand-drawn 3D architecture
lesson. **Plain HTML + JS modules. No build step, no dependencies.**
The browser editor and you (an AI agent) edit the **same files**; the editor
reloads by itself when a file changes on disk.

```
npm run dev        # http://127.0.0.1:5173  (node tools/serve.js)
npm run validate   # check every diagram + component — run after every edit
```

## What to touch

| Task | Edit | Don't edit |
|---|---|---|
| Draw / change a diagram | `diagrams/<name>.json` or `diagrams/<folder>/<name>.json` | anything else |
| Group diagrams | a folder `diagrams/<NN-folder>/` (+ optional `_folder.json`) | |
| New kind of block | new file `components/<type>.js` (copy `components/_template.js`) | `editor/` |
| The user's own block (local, not in git) | `custom-components/my-<name>.json` (data only, see below) | `components/` |
| New icon for blocks | add a key in `iso/icons.js` | |
| New color / flow type | `iso/tokens.js` (+ the list in `iso/schema.js` docs if relevant) | |
| Editor behaviour / UI | `editor/` | |

Always finish with `npm run validate` and fix every ✗ it prints.

## Diagram files (`diagrams/*.json`, `diagrams/<folder>/*.json`)

Diagrams can sit at the top of `diagrams/` or in **one level** of folders (the editor's *Diagrams* tab shows them as a tree):

```
diagrams/
  chat-system.json                 → diagram "chat-system"
  01-the-stakes/                   → folder; the number prefix sets the order ("01 · The Stakes")
    _folder.json                   → optional: { "name": "The Stakes", "color": "sand" }   (color = a block color key)
    mobile.json                    → diagram "01-the-stakes/mobile"  (URL ?d=01-the-stakes/mobile)
```
Folder and file names follow the id rule below. Files/folders starting with `_` or `.` are not diagrams.
Import/export (Diagrams tab → ⇅ or a row's ⋯ menu): a single diagram is its plain `.json`; a folder or everything is a
bundle `{ "isoStudio": "bundle", "version": 1, "folders": [{id, name, color}], "diagrams": { "<folder>/<name>": <diagram> } }`.
Both also carry `"customComponents": { "<type>": <def> }` when a diagram uses custom components; import installs them and drops the key.

Full typed spec: `iso/schema.js` (JSDoc typedefs). Short version:

```jsonc
{
  "title": "Chat System",
  "description": "optional one-liner",
  "pages": [                                   // tabs at the bottom of the editor
    {
      "id": "overview", "name": "Overview",    // id: lowercase-dashes, unique
      "kpis":    [{ "label": "Delivery time", "value": "110 ms", "tone": "orange" }],
      "nodes":   [{ "id": "chat", "type": "service", "at": [7, 7], "label": "Chat\nService", "color": "blue", "props": { "replicas": 12 } }],
      "links":   [{ "from": "gw1", "to": "chat", "flow": "message" },
                  { "from": "chat", "to": "store", "style": "dashed", "flow": "store-write", "reverse": false, "curve": 0, "arrows": "end" }],
      "labels":  [{ "id": "note", "text": "bob: online · 30 s TTL", "at": [9, 14], "tone": "green", "icon": "♥" }],
      "regions": [{ "id": "data-tier", "label": "data tier", "from": [6, 4], "to": [11, 8], "color": "purple" }],
      "steps":   [{ "title": "Store first", "tag": "DURABILITY", "body": "…", "keyIdea": "…",
                    "show": ["store"], "flows": ["chat->store"] }]
    }
  ]
}
```

### Rules
- **Ids** (`nodes`, `labels`, `regions` share one namespace per page): `^[a-z0-9][a-z0-9-_]*$`.
- **`type`** = a file name in `components/` without `.js`. List them with `npm run validate` (first line).
- **`scale`** (optional, 0.4–3, default 1) resizes a block; wires attach to its larger edge. The editor sets it from the corner grips or the inspector's Size field.
- **`label`** omitted → the component's default label. `"\n"` breaks lines (hex blocks fit ~2 lines of ~10 chars).
- **Colors**: `blue orange green purple yellow red sand ink`. **Tones** (pills): `plain green orange purple yellow red blue`.
- **Flows** (animated packets): `message store-write lookup push heartbeat failed`.
- **Link id** = `"from->to"` unless the link has its own `"id"`. Steps refer to links by this id.
- **Link `color`** (optional): same names as block colors, drawn darker (`WIRES` in `iso/tokens.js`). Omitted → ink for solid, grey for dashed.
- **Link defaults**: `style` solid; `arrows` both for solid, end for dashed.

### Coordinates — the isometric grid
`at: [x, y]` is a tile. **+x goes down-right ↘, +y goes down-left ↙.**

```
              [0,0]
          [0,1]   [1,0]
      [0,2]   [1,1]   [2,0]          screen-right  = +x −y   ([1,-1])
          [1,2]   [2,1]              screen-down   = +x +y   ([1, 1])
              [2,2]
```
- Keep **≥ 4 tiles** between block centers (blocks are ~3 tiles wide). Phones/desktops need ~5.
- Screen layout helper: to put B to the right of A, add `[+2, -2]`; below A, add `[+2, +2]`.
- A good default page spans x ∈ [0, 16], y ∈ [0, 14]. The editor auto-fits on load.
- Labels (pills) float; put them ~1–2 tiles below/beside what they describe.

### Steps (Present mode)
- A step's `show` lists ids that **appear at that step and stay**. Ids not in any `show` are always visible.
- A link is visible once both its ends are visible.
- `flows` = link ids that animate during the step. Omit `flows` to animate every visible flow.
- Typical lesson: 4–8 steps, first one is the brief (just clients), last one a trade-off or recap.

## Components (`components/*.js`)

One file per block type. Copy `components/_template.js`:

```js
// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "cdn",                    // MUST equal the file name
  name: "CDN",                    // library label
  category: "Network",            // Compute | Languages | Network | Data | Clients | AWS | AWS Network | Slack | Atlassian | (new group)
  description: "Content delivery network edge cache.",
  defaults: { label: "CDN", color: "purple" },
  props: { pops: { type: "number", default: 200 } },   // shown in the inspector
  radius: 54,                     // hover-frame size (px from center); wires stop at the drawn outline
  render(g, node) {               // (0,0) = center of the ground tile; up is -y
    hexBlock(g, { color: node.color, label: node.label, icon: "globe" });
  },
};
```

Primitives (`iso/primitives.js`) — compose these, don't draw raw polygons unless you must:

| Primitive | Use for |
|---|---|
| `hexBlock(g, {w, h, d, color, label, icon})` | services, gateways, caches — label + icon on top |
| `slabBlock(g, {a, d, color, label, sub, icon})` | AWS services, queues, streams, buckets — icon on a beveled top, label on the left side face, `sub` on the right |
| `boxBlock(g, {a, d, color, label, icon})` | plain cuboid, label + icon on top (legacy look) |
| `cylinder(g, {rx, ry, hgt, color, icon})` | databases — then `pill()` beside it for the label |
| `pedestal(g, {w, d, color})` → top y, then `phone(g, x, y)` / `phoneBack(g, x, y, brand)` / `monitor(g, x, y)` / `browserWindow(g, x, y)` / `tablet(g, x, y)` / `person(g, x, y, color)` | clients — `pill()` below for the label |
| `pill(g, x, y, text, {tone, icon})` | labels |
| `icon(g, name, x, y, scale)` · `text(g, x, y, str, opts)` · `el(tag, attrs, parent)` | details |

Icons available: see `iso/icons.js` (server, gateway, bell, sign, db, bolt, queue, lb, search, lambda, cog, globe, file, lock, stream, bucket, user;
network: nat, arch, hub, plug, shield, link;
phones (back view): iphone, android, huawei;
Slack-style: channel, message, thread, dm, mention, bot, app, webhook, slash, workflow, reaction, huddle, key, workspace;
AWS extras: fanout, container, bus; Atlassian-style: ticket, test, page, branch;
network extras: dns, wall; observability: chart, logs, trace, siren; external: cloud, card, mail;
AI: spark, agent, embed, vector, guard, tool; compute/clients: chip, clock, vm; network: gauge, proxy, mesh;
data: kv, warehouse, lake, graph, pipeline; security: vault, idcard; DevOps: cicd; AWS extras: k8s, query, topic, nn;
runnable files: jar, pyfile, terminal; languages: snake, coffee, gem, lang-js, lang-ts, lang-go, lang-rs, lang-c, lang-cpp, lang-cs, lang-kt, lang-swift, lang-php, lang-dart).
Add one there as `name: (g, el) => { el("path", { d: "…" }, g); }` in a 20×20 box centered on 0,0.

Rules: no top-level DOM access in components (they are imported by Node in `validate`), no imports
outside `iso/`, keep `render` pure (same node → same drawing).

## Custom components (`custom-components/*.json`)

Made by the user with the "New component" form; **git-ignored**, data only — never put JS there, and don't use them in
diagrams meant to be committed. Format, checks and renderer: `iso/custom.js` (editor, server and `validate` share it).

```jsonc
{
  "type": "my-ledger",            // = file name, always starts with "my-"
  "name": "Ledger", "category": "Custom", "description": "optional",
  "base": "slab",                 // slab hex box cylinder phone tablet monitor browser person
  "icon": "vault",                // key of iso/icons.js (slab, hex, box, cylinder)
  "defaults": { "label": "Ledger", "color": "green" },
  "props": { "version": { "type": "string", "default": "v2" } },
  "sub": "version"                // slab only: the prop written on the right side
}
```

## Editor (`editor/`)
- `store.js` — single state + `mutate()` (undo history, autosave via `PUT /api/diagrams/:name`).
- `canvas.js` — draws a page (`drawScene`) and handles pointer input. Hovering a block shows a dashed frame with 4 yellow connection handles (click → linked copy, drag → link to a block or drop a linked copy).
- `intro.js` — Present mode entrance: new blocks drop in one by one (order = the `show` lists), then new wires grow. Timings are the constants at the top.
- `panels/quickadd.js` — hold ⌥ Option over the canvas: floating component palette, drag tiles in; release ⌥ to close.
- `layout.js` — resizable / collapsible side panels (drag the gutters, `[` `]`), saved in localStorage.
- `registry.js` — loads `components/*.js` (cache-busted on change) and `custom-components/*.json`.
- `panels/componentform.js` — dialog to create / edit / delete a custom component.
- `panels/diagrams.js` — left panel tabs (Diagrams | Components) and the diagrams folder tree: open, move (drag onto a folder), rename, folder color, import / export.
- `panels/*.js` — topbar, library, stage (KPIs, tools, pages), inspector, steps, source, present.
- `dom.js` — `h()` element helper and `render()` that keeps input focus.
- `export.js` — Export menu: SVG / PNG / JPG / PDF / GIF / MP4 of the current page (grid on by default, no libraries; the PDF embeds a 2× JPG).
- `movie.js` — what GIF and MP4 files show, frame by frame: the packets in a seamless loop, or the steps with their narration (entrance from `intro.js`). Sizes (`SIZES`) and timings are the constants at the top.
- `gif.js` — GIF encoder (palette, frame differences, LZW). `mp4.js` — MP4 file writer; the frames are encoded by the browser (WebCodecs, H.264 or else VP9). No DOM in either.
- `tooltip.js` — hover tooltips: give any element `data-tip` (name) and `data-tip-desc` (description).
- `tools/serve.js` — localhost-only static server (rejects foreign `Host`/`Origin`; writes need header `X-Iso-Studio: 1`) + file API (`/api/tree`, `/api/diagrams/:folder/:name`, `/api/folders/:id`, `/api/move`, `/api/custom-components/:type`) + SSE change events. `tools/tree.js` — diagram folder layout on disk. `tools/validate.js` — CLI checks.

Conventions: ES modules, `// @ts-check` + JSDoc types, no frameworks, no npm packages.
Files written by the editor are formatted by `iso/format.js` (one node/link per line) — keep that layout when editing by hand, or run `npm run validate -- --format`.
