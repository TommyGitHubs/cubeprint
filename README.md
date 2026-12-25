# Cubeprint

Draw isometric 3D system-design diagrams (hex blocks, cylinder databases, phones on pedestals,
packets moving along the wires), with multiple pages like draw.io and a Present mode that walks through steps.

**Plain HTML + JS. No build step, no dependencies.** All you need is Node ≥ 20.

![Cubeprint editor: a serverless checkout diagram built from AWS blocks](docs/screenshots/editor.png)

```bash
npm run dev        # opens http://127.0.0.1:5173
npm run validate   # checks diagrams/*.json and components/*.js
```

## Demos

Both diagrams ship in `diagrams/` — open them with `npm run dev`.

**Present mode** walks through a diagram one step at a time: new blocks appear, only the relevant packets move,
and the side panel tells the story (`diagrams/serverless-checkout.json`, step 4 of 6).

![Present mode: step 4 of the serverless checkout lesson](docs/screenshots/present.png)

**Multiple pages** per diagram, like draw.io — here the overview of a chat system, with *Storage* and
*Failure: gateway dies* pages next to it (`diagrams/chat-system.json`).

![A chat-system diagram with gateways, a session registry and phones](docs/screenshots/chat-system.png)

## Usage

| Task | How |
|---|---|
| Add a block | Drag it from the library on the left onto the canvas, or click its tile |
| Make your own block | **Components** tab → **＋ New component**: pick a shape, icon, color and properties. Hover its tile and click ✎ to edit or delete it |
| Connect blocks | Press **C**, click block A then block B (hold Shift to keep connecting) |
| Region / label | Press **R** and drag on the grid · press **T** and click to place a label |
| Edit | Select it and change it in the **Inspect** tab; double-click to edit the label |
| Pages | Tabs below the canvas, **+ Page**, double-click to rename |
| Steps | **Steps** tab: add a step, select it, then add blocks → they appear at that step |
| Present | **▶ Present** (key P), ← → to change step, Esc to exit |
| Export an image | **⇪ Export ▾** → SVG, PNG, JPG, PDF, animated GIF or MP4 video. GIF and MP4 show the moving packets or play the steps like Present, in size Small, Medium or High (grid included by default; untick *Include grid* to hide it) |

Every change is saved automatically to `diagrams/<name>.json`.

### Your own components

Components made in the editor are saved in `custom-components/`, one JSON file each. That folder is **git-ignored**,
so it never mixes with the project — and it is not backed up by git either.

- They are plain data (shape, icon, color, properties); no code from these files runs.
- To share a diagram that uses them, use **Export** in the Diagrams tab: the file carries the components it needs, and
  importing it installs them. If a different component with the same name already exists, the imported one is renamed.
- Committing such a diagram without them means teammates see a placeholder block and `npm run validate` fails for them.

## Using it as a team (via git)

Everyone runs the editor on their own machine; diagrams are shared through this git repo. There is no shared server.

1. Install [Node ≥ 20](https://nodejs.org), then `git clone` the repo and run `npm run dev`.
2. Open `http://127.0.0.1:5173` (or `localhost:5173`). No `npm install` needed.
3. When you're done drawing: run `npm run validate`, then commit the files in `diagrams/` and open a pull request like any other code change.
4. Before editing a diagram someone else is also working on, `git pull` first. Each node/link sits on its own line
   (`iso/format.js`), so conflicts are usually small and easy to fix by hand; afterwards run `npm run validate -- --format`.

Notes:
- The server only listens on `127.0.0.1`, so colleagues **cannot** open your editor over the network — send them a PR link or an SVG file.
- The server rejects requests coming from other websites (it checks `Host`/`Origin`, and writes must carry the header `X-Iso-Studio: 1`).
  A script of your own that writes through the API must add that header; editing `diagrams/*.json` files directly doesn't need it.
- The server does not follow symlinks and does not allow the editor to be embedded in other pages (clickjacking protection).
  Don't commit symlinks — `npm run validate` will flag them.
- Font: the editor uses JetBrains Mono if it's installed, otherwise the system monospace font. Nothing is downloaded from the internet.

### Reviewing pull requests

| PR changes | What it is | How to review |
|---|---|---|
| `diagrams/**/*.json` | Plain data — the editor can't run anything from it | Reviewing the diagram content is enough |
| `components/`, `iso/`, `editor/`, `tools/`, `index.html`, `package.json` | **Real code**: runs in the browser, and `npm run validate` imports `components/` in Node with full access to your machine | Review it like code, **before** pulling it and running `npm run dev` / `validate` |

Tip: set up `CODEOWNERS` for the code folders above so every PR touching them needs an approver.
Diagrams describe internal architecture — keep the repo **private** and only grant access to people who need it.

## Working with AI

There is no AI built into the app. Instead, the source is laid out so that AI agents (Claude Code, …) can edit the files directly:

- Diagrams are **JSON** (`diagrams/`) — the AI writes/edits them and the editor reloads by itself.
- A component is **one small file** (`components/`) assembled from the ready-made shapes in `iso/primitives.js`.
- `npm run validate` reports specific errors so the AI can fix them itself.
- Ground rules for AI: [AGENTS.md](AGENTS.md).

Example requests:
> Draw a new "URL shortener" page in diagrams/system-design.json: client, API, cache, DB, with 5 steps.

> Create a purple `cdn` component with the globe icon, in the Network group.

## Structure

```
index.html          editor
brand/logo.svg      logo and favicon
docs/screenshots/   README images
editor/             editor code (canvas, store, panels)
iso/                tokens, isometric grid, shapes, schema, format
components/         one file per block type (copy _template.js)
custom-components/  your own components (.json, git-ignored)
diagrams/           diagrams (.json), optionally grouped in folders
tools/serve.js      local server: file API + auto-reload
tools/validate.js   checks
mockup/             original mockup
```
