// @ts-check
// "New component" / "Edit component" dialog. Builds a plain-data component (iso/custom.js)
// and saves it to custom-components/<type>.json. The preview uses the same renderer as the canvas.
import { h, render } from "../dom.js";
import { el, icon } from "../../iso/primitives.js";
import { ICONS } from "../../iso/icons.js";
import { COLORS } from "../../iso/tokens.js";
import { BASES, toComponent, validateCustom, normalizeCustom } from "../../iso/custom.js";
import { registry } from "../registry.js";
import { emit, flushSave, revalidate, WRITE } from "../store.js";
import { slug } from "./diagrams.js";
import { categoriesOf, fitPreviews, renderLibrary } from "./library.js";

/** @typedef {{key: string, type: string, value: string}} PropRow */

const url = (type) => `/api/custom-components/${type}`;

async function call(path, init) {
  const res = await fetch(path, { cache: "no-store", ...init, headers: WRITE });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? res.statusText);
  return body;
}

/** Create or overwrite a component file. */
export const saveCustom = (def, create) => call(`${url(def.type)}${create ? "?create=1" : ""}`, { method: "PUT", body: JSON.stringify(def) });

/** Reload the custom components and everything that shows them. */
export async function refreshCustom() {
  await registry.loadCustom();
  revalidate();
  renderLibrary(/** @type {HTMLElement} */ (document.getElementById("library")));
  emit();
}

/** @param {import("../../iso/custom.js").CustomDef} [existing] omit to create a new one */
export function openComponentForm(existing) {
  const d = {
    name: existing?.name ?? "",
    category: existing?.category ?? "Custom",
    description: existing?.description ?? "",
    base: existing?.base ?? "slab",
    icon: existing ? existing.icon : "cog",
    label: existing?.defaults?.label ?? "",
    color: existing?.defaults?.color ?? "blue",
    sub: existing?.sub ?? "",
    /** @type {PropRow[]} */
    props: Object.entries(existing?.props ?? {}).map(([key, p]) => ({ key, type: p.type, value: String(p.default ?? "") })),
  };
  const typeOf = () => existing?.type ?? `my-${slug(d.name).replace(/^my-/, "").slice(0, 60)}`;

  /** The form as a component definition (may still be invalid). */
  function toDef() {
    const props = {};
    for (const p of d.props) {
      const spec = /** @type {any} */ ({ type: p.type });
      if (p.type === "boolean") spec.default = p.value === "true";
      else if (p.value !== "") spec.default = p.type === "number" ? Number(p.value) : p.value;
      props[p.key.trim()] = spec;
    }
    return /** @type {import("../../iso/custom.js").CustomDef} */ ({
      type: typeOf(), name: d.name.trim(), category: d.category.trim() || "Custom",
      ...(d.description.trim() ? { description: d.description.trim() } : {}),
      base: d.base,
      ...(BASES[d.base].icon && d.icon ? { icon: d.icon } : {}),
      defaults: { ...(d.label || d.name.trim() ? { label: d.label || d.name.trim() } : {}), color: d.color },
      ...(d.props.length ? { props } : {}),
      ...(d.base === "slab" && d.sub ? { sub: d.sub } : {}),
    });
  }

  const preview = h("div", { class: "cf-preview" });
  const fileName = h("code");
  const errors = h("div", { class: "errors", role: "alert", hidden: true });
  const usage = h("div", { class: "muted cf-usage" });
  const body = h("div", { class: "cf-body" });

  function refresh() {
    const def = toDef();
    const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg")));
    const g = /** @type {SVGGElement} */ (el("g", {}, svg));
    toComponent(def).render(g, /** @type {any} */ ({ label: def.defaults?.label ?? "", color: d.color }));
    preview.replaceChildren(svg);
    if (dlg.isConnected) fitPreviews([svg]);
    fileName.textContent = existing || slug(d.name) ? `custom-components/${def.type}.json` : "custom-components/…";
  }
  function showErrors(list) {
    errors.hidden = !list.length;
    errors.replaceChildren(...list.map((e) => h("div", null, e)));
    if (list.length) errors.scrollIntoView({ block: "nearest" });
  }

  const field = (label, ...control) => h("div", { class: "field" }, h("label", null, label), ...control);
  /** Text input bound to d[key]. */
  const input = (key, attrs = {}) => h("input", { value: d[key], "data-bind": `cf-${key}`, "aria-label": key, oninput: (e) => { d[key] = e.target.value; refresh(); }, ...attrs });
  /** A row of buttons where one is on. */
  const pick = (cls, key, options, draw, after = refresh) => {
    const box = h("div", { class: cls }, options.map((k) => h("button", {
      type: "button", class: d[key] === k ? "on" : "", title: k ?? "no icon", "aria-label": k ?? "no icon", "aria-pressed": String(d[key] === k),
      onclick: (e) => {
        d[key] = k;
        for (const b of box.children) { b.classList.toggle("on", b === e.currentTarget); b.setAttribute("aria-pressed", String(b === e.currentTarget)); }
        after();
      },
      ...(key === "color" ? { style: { background: COLORS[/** @type {keyof COLORS} */ (k)][1] } } : {}),
    }, draw(k))));
    return box;
  };
  const iconArt = (k) => {
    if (!k) return "∅";
    const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg", { viewBox: "-12 -12 24 24" })));
    icon(/** @type {any} */ (svg), k);
    return svg;
  };

  function propRow(p, i) {
    const value = p.type === "boolean"
      ? h("select", { "aria-label": "default value", onchange: (e) => { p.value = e.target.value; refresh(); } },
        ["false", "true"].map((v) => h("option", { value: v, selected: (p.value === "true") === (v === "true") }, v)))
      : h("input", { value: p.value, type: p.type === "number" ? "number" : "text", step: "any", placeholder: "default", "aria-label": "default value", "data-bind": `cf-pv-${i}`, oninput: (e) => { p.value = e.target.value; refresh(); } });
    return h("div", { class: "hrow cf-prop" },
      h("input", {
        value: p.key, placeholder: "name", "aria-label": "property name", "data-bind": `cf-pk-${i}`,
        oninput: (e) => { if (d.sub && d.sub === p.key) d.sub = e.target.value; p.key = e.target.value; refresh(); },
        onchange: paint, // the "right side text" list shows the names
      }),
      h("select", { "aria-label": "property type", onchange: (e) => { p.type = e.target.value; p.value = ""; paint(); } },
        ["string", "number", "boolean"].map((t) => h("option", { value: t, selected: p.type === t }, t))),
      value,
      h("button", { type: "button", class: "x", title: "Remove property", onclick: () => { d.props.splice(i, 1); if (d.sub === p.key) d.sub = ""; paint(); } }, "×"));
  }

  function paint() {
    const named = d.props.filter((p) => p.key.trim());
    render(body,
      h("div", { class: "grid2" },
        field("Name", input("name", { placeholder: "Ledger service", maxlength: 60 })),
        field("Category", input("category", { list: "cf-cats", maxlength: 40 }), h("datalist", { id: "cf-cats" }, categoriesOf(registry.all()).map((c) => h("option", { value: c }))))),
      field("Shape", pick("chips cf-shapes", "base", Object.keys(BASES), (k) => BASES[k].name, paint)),
      field("Color", pick("swatches", "color", Object.keys(COLORS), () => null)),
      BASES[d.base].icon ? field("Icon", pick("cf-icons", "icon", [undefined, ...Object.keys(ICONS)], iconArt)) : null,
      field("Default label", h("textarea", { rows: 2, maxlength: 80, placeholder: "same as the name", value: d.label, "data-bind": "cf-label", "aria-label": "default label", oninput: (e) => { d.label = e.target.value; refresh(); } })),
      field("Description", input("description", { maxlength: 300 })),
      field("Properties",
        h("div", { class: "cf-props" }, d.props.map(propRow),
          h("button", { type: "button", class: "ghost", onclick: () => { d.props.push({ key: "", type: "string", value: "" }); paint(); } }, "+ add property"))),
      d.base === "slab" && named.length ? field("Text on the right side",
        h("select", { "aria-label": "text on the right side", onchange: (e) => { d.sub = e.target.value; refresh(); } },
          h("option", { value: "" }, "nothing"),
          named.map((p) => h("option", { value: p.key.trim(), selected: d.sub === p.key.trim() }, `value of “${p.key.trim()}”`)))) : null);
    refresh();
  }

  let busy = false;
  async function run(fn) {
    if (busy) return;
    busy = true;
    try { await fn(); } catch (err) { showErrors([/** @type {Error} */ (err).message]); } finally { busy = false; }
  }

  const submit = () => run(async () => {
    if (!slug(d.name)) return showErrors(["Give the component a name with at least one letter or digit."]);
    const keys = d.props.map((p) => p.key.trim());
    if (keys.some((k) => !k)) return showErrors(["Every property needs a name (or remove the empty one)."]);
    if (new Set(keys).size !== keys.length) return showErrors(["Two properties have the same name."]);
    const def = toDef();
    const errs = validateCustom(def);
    if (errs.length) return showErrors(errs);
    await saveCustom(normalizeCustom(def), !existing);
    await refreshCustom();
    dlg.close();
  });

  const remove = () => run(async () => {
    if (!existing) return;
    await flushSave(); // so the usage list sees the latest edits
    const used = await call(`${url(existing.type)}/usage`);
    const warn = used.length ? `\n\nStill used in: ${used.join(", ")}.\nThose blocks will show a placeholder.` : "";
    if (!confirm(`Delete “${existing.name}”? The file is not in git, so this cannot be undone.${warn}`)) return;
    await call(url(existing.type), { method: "DELETE" });
    await refreshCustom();
    dlg.close();
  });

  const dlg = /** @type {HTMLDialogElement} */ (h("dialog", { class: "cform", "aria-label": existing ? "Edit component" : "New component" },
    h("form", { onsubmit: (e) => { e.preventDefault(); submit(); } },
      h("div", { class: "cf-head" }, h("b", null, existing ? "Edit component" : "New component"), h("button", { type: "button", class: "x", title: "Close", onclick: () => dlg.close() }, "×")),
      h("div", { class: "cf-main" },
        h("div", { class: "cf-side" }, preview, h("div", { class: "muted cf-file" }, fileName), usage),
        body),
      errors,
      h("div", { class: "cf-foot" },
        existing ? h("button", { type: "button", class: "btn danger", onclick: remove }, "Delete") : null,
        h("span", { class: "spacer" }),
        h("button", { type: "button", class: "btn", onclick: () => dlg.close() }, "Cancel"),
        h("button", { type: "submit", class: "btn primary" }, existing ? "Save" : "Create")))));
  dlg.addEventListener("keydown", (e) => e.stopPropagation()); // canvas shortcuts (⌫, V, P…) must not fire from here
  dlg.addEventListener("close", () => dlg.remove());

  document.body.append(dlg);
  dlg.showModal();
  paint();
  /** @type {HTMLElement | null} */ (body.querySelector("input"))?.focus();
  if (existing) flushSave().then(() => call(`${url(existing.type)}/usage`)).then((used) => {
    if (used.length) usage.textContent = `Used in ${used.length} diagram${used.length > 1 ? "s" : ""}: ${used.join(", ")}. Changes apply to all of them.`;
  }).catch(() => { /* only a hint */ });
}
