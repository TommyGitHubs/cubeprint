// @ts-check
// The diagram file format (diagrams/*.json) and the component contract (components/*.js).
// Shared by the editor (browser) and tools/validate.js (Node). No DOM here.
import { COLORS, WIRES, FLOWS, LINK_STYLES, ARROWS, TONES } from "./tokens.js";

/** @typedef {[number, number]} Tile  Grid position [x, y]. +x ↘, +y ↙ (see iso/projection.js). */

/**
 * @typedef {object} Node
 * @property {string} id        Unique within the page. Lowercase, digits, dashes.
 * @property {string} type      Component type (file name in components/, without .js).
 * @property {Tile} at          Tile the block stands on.
 * @property {string} [label]   Text on/near the block. "\n" for a line break.
 * @property {string} [color]   Key of COLORS (blue, orange, green, purple, yellow, red, sand, ink).
 * @property {number} [scale]   Size multiplier, 0.4–3. Default 1. Wires attach further out on bigger blocks.
 * @property {Record<string, string|number|boolean>} [props]  Free-form properties shown in the inspector.
 */

/**
 * @typedef {object} Link
 * @property {string} [id]      Optional. Defaults to "from->to".
 * @property {string} from      Node id.
 * @property {string} to        Node id.
 * @property {"solid"|"dashed"} [style]   Default "solid".
 * @property {"both"|"end"|"none"} [arrows] Default "both" for solid, "end" for dashed.
 * @property {string} [flow]    Key of FLOWS → animated packets on this link.
 * @property {boolean} [reverse] Packets travel to → from.
 * @property {string} [color]   Key of WIRES (same names as block colors). Omitted = dark ink for solid, grey for dashed.
 * @property {number} [curve]   Bend in px (+/-). 0 = straight.
 */

/** @typedef {{id: string, text: string, at: Tile, tone?: string, icon?: string}} Label  Free-floating pill. */
/** @typedef {{id: string, label?: string, from: Tile, to: Tile, color?: string}} Region  Dashed area on the ground. */
/** @typedef {{label: string, value: string, tone?: string}} Kpi */

/**
 * @typedef {object} Step
 * @property {string} title
 * @property {string} [tag]      Small badge, e.g. "TRADE-OFF".
 * @property {string} [body]     Narration shown in Present mode.
 * @property {string} [keyIdea]
 * @property {string[]} [show]   Ids (nodes/labels/regions) that APPEAR at this step and stay afterwards.
 * @property {string[]} [flows]  Link ids animated during this step. Omit = all visible flows.
 */

/**
 * @typedef {object} Page
 * @property {string} id
 * @property {string} name
 * @property {Kpi[]} [kpis]
 * @property {Node[]} nodes
 * @property {Link[]} [links]
 * @property {Label[]} [labels]
 * @property {Region[]} [regions]
 * @property {Step[]} [steps]
 */

/** @typedef {{title: string, description?: string, pages: Page[]}} Diagram */

/**
 * @typedef {object} PropSpec
 * @property {"number"|"string"|"boolean"} type
 * @property {any} [default]
 */

/**
 * The contract every file in components/ exports as default.
 * @typedef {object} ComponentDef
 * @property {string} type          Must equal the file name.
 * @property {string} name          Shown in the library.
 * @property {string} category      Library group: Compute, Data, Network, Clients, ...
 * @property {string} [description]
 * @property {{label?: string, color?: string}} [defaults]
 * @property {Record<string, PropSpec>} [props]
 * @property {number} [radius]      Size (px from the center) of the hover frame / connect target. Default 50. Wires stop at the drawn outline.
 * @property {number} [lift]        Height (px) of the wire attach point above the ground. Default 18.
 * @property {import("./custom.js").CustomDef} [custom]  Set only on components made from custom-components/*.json.
 * @property {(g: SVGGElement, node: Node & {label: string, color: string}) => void} render
 *           Draw into g. (0,0) = center of the ground tile. node already has defaults applied.
 */

export const ID_RE = /^[a-z0-9][a-z0-9-_]*$/;

/** @param {Link} l */
export const linkId = (l) => l.id ?? `${l.from}->${l.to}`;

/** Ids referenced by any step's `show`. Things never listed are always visible. */
export function stepped(page) {
  const s = new Set();
  for (const st of page.steps ?? []) for (const id of st.show ?? []) s.add(id);
  return s;
}

/**
 * Which ids are visible at a step (-1 = everything).
 * @param {Page} page @param {number} step
 */
export function visibleAt(page, step) {
  const all = [...page.nodes, ...(page.labels ?? []), ...(page.regions ?? [])].map((x) => x.id);
  if (step < 0 || !page.steps?.length) return new Set(all);
  const gated = stepped(page);
  const vis = new Set(all.filter((id) => !gated.has(id)));
  page.steps.slice(0, step + 1).forEach((st) => (st.show ?? []).forEach((id) => vis.add(id)));
  return vis;
}

/** The step at which an id first appears, or -1 if always visible. */
export function appearsAt(page, id) {
  return (page.steps ?? []).findIndex((st) => (st.show ?? []).includes(id));
}

const isTile = (t) => Array.isArray(t) && t.length === 2 && t.every((n) => Number.isFinite(n));

/**
 * Validate a diagram. Returns human-readable errors ("pages[0].links[3].to: unknown node \"gw3\"").
 * @param {any} doc
 * @param {string[]} [types] Known component types. Skip the type check if omitted.
 * @returns {string[]}
 */
export function validateDiagram(doc, types) {
  /** @type {string[]} */
  const errs = [];
  const e = (p, m) => errs.push(`${p}: ${m}`);
  if (!doc || typeof doc !== "object") return ["root: must be an object"];
  if (typeof doc.title !== "string") e("title", "must be a string");
  if (!Array.isArray(doc.pages) || !doc.pages.length) {
    e("pages", "must be a non-empty array");
    return errs;
  }
  const pageIds = new Set();
  doc.pages.forEach((pg, pi) => {
    const P = `pages[${pi}]`;
    if (typeof pg.id !== "string" || !ID_RE.test(pg.id)) e(`${P}.id`, "must be lowercase letters, digits, - or _");
    else if (pageIds.has(pg.id)) e(`${P}.id`, `duplicate page id "${pg.id}"`);
    pageIds.add(pg.id);
    if (typeof pg.name !== "string") e(`${P}.name`, "must be a string");
    if (!Array.isArray(pg.nodes)) e(`${P}.nodes`, "must be an array");

    const ids = new Set();
    const nodeIds = new Set();
    const claim = (p, id) => {
      if (typeof id !== "string" || !ID_RE.test(id)) e(`${p}.id`, `bad id ${JSON.stringify(id)} (use lowercase, digits, -)`);
      else if (ids.has(id)) e(`${p}.id`, `duplicate id "${id}" (nodes, labels and regions share ids)`);
      ids.add(id);
    };

    (pg.nodes ?? []).forEach((n, i) => {
      const p = `${P}.nodes[${i}]`;
      claim(p, n.id);
      nodeIds.add(n.id);
      if (typeof n.type !== "string") e(`${p}.type`, "missing");
      else if (types && !types.includes(n.type) && n.type.startsWith("my-")) e(`${p}.type`, `custom component "${n.type}" is not in custom-components/ (that folder is not in git: import a diagram export that contains it, or create it)`);
      else if (types && !types.includes(n.type)) e(`${p}.type`, `unknown component "${n.type}" (known: ${types.join(", ")})`);
      if (!isTile(n.at)) e(`${p}.at`, "must be [x, y] numbers");
      if (n.color !== undefined && !(n.color in COLORS)) e(`${p}.color`, `unknown color "${n.color}" (${Object.keys(COLORS).join(", ")})`);
      if (n.props !== undefined && (typeof n.props !== "object" || Array.isArray(n.props))) e(`${p}.props`, "must be an object");
      if (n.scale !== undefined && !(typeof n.scale === "number" && n.scale >= 0.4 && n.scale <= 3)) e(`${p}.scale`, "must be a number between 0.4 and 3");
    });
    (pg.labels ?? []).forEach((l, i) => {
      const p = `${P}.labels[${i}]`;
      claim(p, l.id);
      if (typeof l.text !== "string") e(`${p}.text`, "must be a string");
      if (!isTile(l.at)) e(`${p}.at`, "must be [x, y] numbers");
      if (l.tone !== undefined && !(l.tone in TONES)) e(`${p}.tone`, `unknown tone "${l.tone}" (${Object.keys(TONES).join(", ")})`);
    });
    (pg.regions ?? []).forEach((r, i) => {
      const p = `${P}.regions[${i}]`;
      claim(p, r.id);
      if (!isTile(r.from) || !isTile(r.to)) e(p, "from/to must be [x, y] numbers");
      if (r.color !== undefined && !(r.color in COLORS)) e(`${p}.color`, `unknown color "${r.color}"`);
    });

    const linkIds = new Set();
    (pg.links ?? []).forEach((l, i) => {
      const p = `${P}.links[${i}]`;
      if (!nodeIds.has(l.from)) e(`${p}.from`, `unknown node "${l.from}"`);
      if (!nodeIds.has(l.to)) e(`${p}.to`, `unknown node "${l.to}"`);
      if (l.from === l.to) e(p, "a link cannot connect a node to itself");
      if (l.style !== undefined && !LINK_STYLES.includes(l.style)) e(`${p}.style`, `must be one of ${LINK_STYLES.join(", ")}`);
      if (l.color !== undefined && !(l.color in WIRES)) e(`${p}.color`, `unknown color "${l.color}" (${Object.keys(WIRES).join(", ")})`);
      if (l.arrows !== undefined && !ARROWS.includes(l.arrows)) e(`${p}.arrows`, `must be one of ${ARROWS.join(", ")}`);
      if (l.flow !== undefined && !(l.flow in FLOWS)) e(`${p}.flow`, `unknown flow "${l.flow}" (${Object.keys(FLOWS).join(", ")})`);
      const id = linkId(l);
      if (linkIds.has(id)) e(p, `duplicate link "${id}" — give one an explicit "id"`);
      linkIds.add(id);
    });

    (pg.steps ?? []).forEach((st, i) => {
      const p = `${P}.steps[${i}]`;
      if (typeof st.title !== "string") e(`${p}.title`, "must be a string");
      (st.show ?? []).forEach((id) => !ids.has(id) && e(`${p}.show`, `unknown id "${id}"`));
      (st.flows ?? []).forEach((id) => !linkIds.has(id) && e(`${p}.flows`, `unknown link "${id}" (link ids look like "from->to")`));
    });
  });
  return errs;
}
