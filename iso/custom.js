// @ts-check
// Custom components: blocks described as plain DATA in custom-components/<type>.json (git-ignored),
// made with the "New component" form. No code from these files ever runs: toComponent() turns the
// JSON into a normal ComponentDef by calling the ready-made shapes in primitives.js.
// Shared by the editor, tools/serve.js and tools/validate.js. No DOM at the top level.
import { COLORS } from "./tokens.js";
import { ICONS } from "./icons.js";
import { hexBlock, slabBlock, boxBlock, cylinder, pedestal, phone, monitor, browserWindow, tablet, person, pill } from "./primitives.js";

/**
 * @typedef {object} CustomDef
 * @property {string} type           "my-…", equals the file name. The prefix keeps it apart from components/*.js.
 * @property {string} name
 * @property {string} [category]     Default "Custom".
 * @property {string} [description]
 * @property {string} base           Key of BASES.
 * @property {string} [icon]         Key of ICONS (only for bases with an icon).
 * @property {{label?: string, color?: string}} [defaults]
 * @property {Record<string, import("./schema.js").PropSpec>} [props]
 * @property {string} [sub]          Name of the prop written on the right side (slab only).
 */

/** File name / type of a custom component. */
export const CUSTOM_TYPE = /^my-[a-z0-9][a-z0-9-_]{0,59}$/;
const PROP_NAME = /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/;
const PROP_TYPES = ["string", "number", "boolean"];
const MAX_PROPS = 20;
const LIMITS = { name: 60, category: 40, description: 300 };

/** A device standing on a pedestal, label in a pill below. */
const device = (draw, dy, tone) => ({
  radius: 62, lift: 30, icon: false,
  render(g, n) {
    const top = pedestal(g, { color: n.color });
    draw(g, 0, top + dy);
    if (n.label) pill(g, 0, 62, n.label, { icon: tone });
  },
});

/** Shapes a custom component can be built on. @type {Record<string, {name: string, icon: boolean, radius: number, lift: number, render: (g: any, n: any) => void}>} */
export const BASES = {
  slab: { name: "Slab", icon: true, radius: 58, lift: 18, render: (g, n) => slabBlock(g, n) },
  hex: { name: "Hexagon", icon: true, radius: 54, lift: 18, render: (g, n) => hexBlock(g, n) },
  box: { name: "Box", icon: true, radius: 54, lift: 18, render: (g, n) => boxBlock(g, n) },
  cylinder: {
    name: "Cylinder", icon: true, radius: 40, lift: 26,
    render(g, n) {
      cylinder(g, { color: n.color, icon: n.icon ?? "" });
      if (n.label) pill(g, 34 + n.label.length * 3.5 + 18, -44, n.label, { icon: "▤" });
    },
  },
  phone: { name: "Phone", ...device(phone, -2, "👤") },
  tablet: { name: "Tablet", ...device(tablet, 2, "👤") },
  monitor: { name: "Monitor", ...device(monitor, 4, "👤") },
  browser: { name: "Browser", ...device(browserWindow, 2, "◰") },
  person: {
    name: "Person", icon: false, radius: 44, lift: 30,
    render(g, n) {
      const top = pedestal(g, { w: 40, d: 8, color: "sand" });
      person(g, 0, top + 4, n.color);
      if (n.label) pill(g, 0, 40, n.label, { icon: "👤" });
    },
  },
};

const has = (o, k) => typeof k === "string" && Object.hasOwn(o, k);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const KEYS = ["type", "name", "category", "description", "base", "icon", "defaults", "props", "sub"];

/**
 * Check a custom component. Returns human-readable errors, [] when it is fine.
 * @param {any} c @param {string} [file] expected type (the file name without .json) @returns {string[]}
 */
export function validateCustom(c, file) {
  if (!isObj(c)) return ["must be a JSON object"];
  /** @type {string[]} */ const errs = [];
  for (const k of Object.keys(c)) if (!KEYS.includes(k)) errs.push(`unknown field "${k}" (allowed: ${KEYS.join(", ")})`);
  if (typeof c.type !== "string" || !CUSTOM_TYPE.test(c.type)) errs.push(`type must look like "my-block" (my- + lowercase letters, digits, - or _)`);
  else if (file !== undefined && c.type !== file) errs.push(`type is "${c.type}" but the file name says "${file}"`);
  if (typeof c.name !== "string" || !c.name.trim()) errs.push("name is required");
  for (const [k, max] of Object.entries(LIMITS)) {
    if (c[k] !== undefined && typeof c[k] !== "string") errs.push(`${k} must be a string`);
    else if (c[k]?.length > max) errs.push(`${k} is too long (max ${max} characters)`);
  }
  if (!has(BASES, c.base)) errs.push(`base must be one of ${Object.keys(BASES).join(", ")}`);
  if (c.icon !== undefined && !has(ICONS, c.icon)) errs.push(`unknown icon ${JSON.stringify(c.icon)} (see iso/icons.js)`);

  if (c.defaults !== undefined && !isObj(c.defaults)) errs.push("defaults must be an object");
  else if (c.defaults) {
    const { label, color } = c.defaults;
    if (label !== undefined && (typeof label !== "string" || label.length > 80)) errs.push("defaults.label must be a string of at most 80 characters");
    if (color !== undefined && !has(COLORS, color)) errs.push(`defaults.color must be one of ${Object.keys(COLORS).join(", ")}`);
  }

  if (c.props !== undefined && !isObj(c.props)) errs.push("props must be an object");
  else if (c.props) {
    const entries = Object.entries(c.props);
    if (entries.length > MAX_PROPS) errs.push(`too many properties (max ${MAX_PROPS})`);
    for (const [k, p] of entries) {
      if (!PROP_NAME.test(k)) errs.push(`property ${JSON.stringify(k)}: use letters, digits, - and _, starting with a letter`);
      if (!isObj(p) || !PROP_TYPES.includes(p.type)) errs.push(`property "${k}": type must be one of ${PROP_TYPES.join(", ")}`);
      else if (p.default !== undefined && (typeof p.default !== p.type || (p.type === "number" && !Number.isFinite(p.default)))) errs.push(`property "${k}": default must be a ${p.type}`);
      else if (typeof p.default === "string" && p.default.length > 200) errs.push(`property "${k}": default is too long (max 200 characters)`);
    }
  }
  if (c.sub !== undefined) {
    if (c.base !== "slab") errs.push('sub only works with base "slab"');
    if (!isObj(c.props) || !has(c.props, c.sub)) errs.push(`sub must be the name of a property (${JSON.stringify(c.sub)} is not)`);
  }
  return errs;
}

/** Fixed key order, empty fields dropped: same component → same text. Expects a valid def. @param {CustomDef} c @returns {CustomDef} */
export function normalizeCustom(c) {
  /** @type {any} */ const out = { type: c.type, name: c.name.trim(), category: c.category?.trim() || "Custom" };
  if (c.description?.trim()) out.description = c.description.trim();
  out.base = c.base;
  if (c.icon && BASES[c.base].icon) out.icon = c.icon;
  out.defaults = { ...(c.defaults?.label ? { label: c.defaults.label } : {}), color: c.defaults?.color ?? "blue" };
  const props = Object.entries(c.props ?? {});
  if (props.length) out.props = Object.fromEntries(props.map(([k, p]) => [k, { type: p.type, ...(p.default !== undefined ? { default: p.default } : {}) }]));
  if (c.sub) out.sub = c.sub;
  return out;
}

/**
 * Turn the data into a component the editor can draw. Expects a valid def.
 * @param {CustomDef} c @returns {import("./schema.js").ComponentDef}
 */
export function toComponent(c) {
  const base = BASES[c.base];
  return {
    type: c.type, name: c.name, category: c.category || "Custom", description: c.description,
    defaults: c.defaults, props: c.props, radius: base.radius, lift: base.lift,
    custom: c,
    render(g, node) {
      const sub = c.sub ? String(node.props?.[c.sub] ?? c.props?.[c.sub]?.default ?? "") : "";
      base.render(g, { color: node.color, label: node.label, icon: c.icon, sub });
    },
  };
}
