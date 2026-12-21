// @ts-check
// Inspect tab: edit whatever is selected. Nothing selected → diagram & page settings.
import { h } from "../dom.js";
import { el } from "../../iso/primitives.js";
import { COLORS, WIRES, TONES, FLOWS, LINK_STYLES, ARROWS } from "../../iso/tokens.js";
import { ID_RE, linkId, appearsAt } from "../../iso/schema.js";
import { state, page, selected, mutate, emit, setPage } from "../store.js";
import { registry, fileOf } from "../registry.js";
import { deleteSelection, drawNode, nodeScale, SCALE_RANGE } from "../canvas.js";

/** @returns {HTMLElement[]} */
export function inspectorView() {
  const s = state.sel;
  const item = /** @type {any} */ (selected());
  if (!s || !item) return pageView();
  if (s.kind === "node") return nodeView(item);
  if (s.kind === "link") return linkView(item);
  if (s.kind === "label") return labelView(item);
  return regionView(item);
}

// ------------------------------------------------------------------ helpers
const field = (label, ...control) => h("div", { class: "field" }, h("label", null, label), ...control);

/** Edit one property of the selected thing. Typing is merged into one undo step. */
function edit(key, fn) {
  const s = state.sel;
  mutate((_d, p) => {
    const it = find(p, s);
    if (it) fn(it, p);
  }, `${s?.kind}:${s?.id}:${key}`);
}
function find(p, s) {
  if (!s) return null;
  if (s.kind === "node") return p.nodes.find((n) => n.id === s.id);
  if (s.kind === "label") return p.labels?.find((n) => n.id === s.id);
  if (s.kind === "region") return p.regions?.find((n) => n.id === s.id);
  return p.links?.find((l) => linkId(l) === s.id);
}

function swatches(current, options, onPick, allowDefault) {
  return h("div", { class: "swatches" },
    allowDefault ? h("button", { class: `none ${current ? "" : "on"}`, title: "default", onclick: () => onPick(undefined) }) : null,
    Object.entries(options).map(([k, v]) => h("button", { class: current === k ? "on" : "", title: k, style: { background: Array.isArray(v) ? v[1] : v }, onclick: () => onPick(k) })));
}

function tileInputs(key, at, set) {
  return h("div", { class: "grid2" },
    h("input", { type: "number", value: at[0], "data-bind": `${key}-x`, title: "x (↘)", oninput: (e) => set([Number(e.target.value) || 0, at[1]]) }),
    h("input", { type: "number", value: at[1], "data-bind": `${key}-y`, title: "y (↙)", oninput: (e) => set([at[0], Number(e.target.value) || 0]) }));
}

/** "Appears at step" select for nodes, labels and regions. */
function stepSelect(id) {
  const p = page();
  const steps = p.steps ?? [];
  if (!steps.length) return null;
  const cur = appearsAt(p, id);
  return field("Appears at step",
    h("select", {
      onchange: (e) => {
        const v = Number(e.target.value);
        mutate((_d, pg) => {
          for (const st of pg.steps ?? []) if (st.show) st.show = st.show.filter((x) => x !== id);
          if (v >= 0) (pg.steps[v].show ??= []).push(id);
        });
      },
    },
      h("option", { value: -1, selected: cur < 0 }, "Always visible"),
      steps.map((st, i) => h("option", { value: i, selected: cur === i }, `${i + 1}. ${st.title}`))));
}

const del = (what) => h("button", { class: "btn danger", style: { justifyContent: "center" }, onclick: deleteSelection }, `Delete ${what}`, h("span", { class: "kbd" }, "⌫"));

/** Rename a node/label/region id and every reference to it. */
function rename(oldId, raw) {
  const id = raw.trim();
  const p = page();
  if (!id || id === oldId) return;
  if (!ID_RE.test(id)) return alert("Ids use lowercase letters, digits, - and _.");
  if ([...p.nodes, ...(p.labels ?? []), ...(p.regions ?? [])].some((x) => x.id === id)) return alert(`"${id}" is already used on this page.`);
  mutate((_d, pg) => {
    const it = [...pg.nodes, ...(pg.labels ?? []), ...(pg.regions ?? [])].find((x) => x.id === oldId);
    if (it) it.id = id;
    for (const l of pg.links ?? []) {
      const before = linkId(l);
      if (l.from === oldId) l.from = id;
      if (l.to === oldId) l.to = id;
      const after = linkId(l);
      if (before !== after) for (const st of pg.steps ?? []) if (st.flows) st.flows = st.flows.map((f) => (f === before ? after : f));
    }
    for (const st of pg.steps ?? []) if (st.show) st.show = st.show.map((x) => (x === oldId ? id : x));
  });
  if (state.sel) state.sel = { ...state.sel, id };
  emit();
}

function idField(item) {
  return field("Id", h("input", {
    value: item.id, "data-bind": "id", spellcheck: "false",
    onchange: (e) => rename(item.id, e.target.value),
    onkeydown: (e) => e.key === "Enter" && e.target.blur(),
  }));
}

/** Size of a node: slider + percent box + reset. Corner grips on the canvas do the same. */
function sizeInputs(n) {
  const k = nodeScale(n);
  const set = (v) => {
    if (!Number.isFinite(v)) return;
    const c = Math.round(Math.min(SCALE_RANGE[1], Math.max(SCALE_RANGE[0], v)) * 100) / 100;
    edit("scale", (it) => { it.scale = c === 1 ? undefined : c; });
  };
  return h("div", { class: "size-row" },
    h("input", { type: "range", min: SCALE_RANGE[0] * 100, max: SCALE_RANGE[1] * 100, step: 5, value: Math.round(k * 100), "data-bind": "scale-range", oninput: (e) => set(Number(e.target.value) / 100) }),
    h("input", { type: "number", min: SCALE_RANGE[0] * 100, max: SCALE_RANGE[1] * 100, step: 5, value: Math.round(k * 100), "data-bind": "scale-num", title: "percent", onchange: (e) => set(Number(e.target.value) / 100) }),
    h("span", { class: "unit" }, "%"),
    h("button", { class: "ghost", title: "Reset to 100%", disabled: k === 1, onclick: () => set(1) }, "↺"));
}

// ------------------------------------------------------------------ views
function nodeView(n) {
  const def = registry.get(n.type);
  const preview = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (el("svg")));
  const g = el("g", {}, preview);
  drawNode(g, n);
  requestAnimationFrame(() => {
    const b = /** @type {SVGGElement} */ (g).getBBox();
    preview.setAttribute("viewBox", `${b.x - 4} ${b.y - 4} ${b.width + 8} ${b.height + 8}`);
  });

  const specs = def?.props ?? {};
  const keys = [...new Set([...Object.keys(specs), ...Object.keys(n.props ?? {})])];
  return [
    h("div", { class: "sel-head" }, preview, h("div", null,
      h("div", { class: "t" }, (n.label ?? def?.defaults?.label ?? n.id).replace(/\n/g, " ")),
      h("div", { class: "k" }, `${def?.category ?? "?"} / ${def?.name ?? n.type}`))),
    def ? null : h("div", { class: "errors" }, `No component "${n.type}" in components/ or custom-components/.`),
    h("div", { class: "grid2" },
      idField(n),
      field("Type", h("select", { onchange: (e) => edit("type", (it) => { it.type = e.target.value; }) },
        registry.all().sort((a, b) => a.name.localeCompare(b.name)).map((c) => h("option", { value: c.type, selected: c.type === n.type }, c.name)),
        def ? null : h("option", { selected: true }, n.type)))),
    field("Label",
      h("textarea", {
        rows: 2, "data-bind": "label", placeholder: def?.defaults?.label ?? "", value: n.label ?? "",
        oninput: (e) => edit("label", (it) => { it.label = e.target.value || undefined; }),
      })),
    field("Color", swatches(n.color, COLORS, (c) => edit("color", (it) => { it.color = c; }), true)),
    field("Position (tile)", tileInputs("at", n.at, (at) => edit("at", (it) => { it.at = at; }))),
    field("Size", sizeInputs(n)),
    field("Properties",
      h("div", { style: { display: "flex", flexDirection: "column", gap: "5px" } },
        keys.map((k) => {
          const spec = specs[k];
          const v = n.props?.[k] ?? spec?.default;
          const set = (val) => edit(`prop:${k}`, (it) => { it.props = { ...(it.props ?? {}), [k]: val }; });
          return h("div", { class: "hrow" },
            h("span", { style: { width: "84px", flex: "none", overflow: "hidden", textOverflow: "ellipsis" }, title: k }, k),
            spec?.type === "boolean"
              ? h("input", { type: "checkbox", checked: !!v, onchange: (e) => set(e.target.checked) })
              : h("input", {
                type: spec?.type === "number" ? "number" : "text", value: v ?? "", "data-bind": `prop-${k}`,
                oninput: (e) => set(spec?.type === "number" ? Number(e.target.value) : e.target.value),
              }),
            spec ? null : h("button", { class: "x", title: "Remove", onclick: () => edit(`prop:${k}`, (it) => { delete it.props[k]; if (!Object.keys(it.props).length) delete it.props; }) }, "×"));
        }),
        h("button", {
          class: "ghost", onclick: () => {
            const k = prompt("Property name:")?.trim();
            if (k) edit(`prop:${k}`, (it) => { it.props = { ...(it.props ?? {}), [k]: "" }; });
          },
        }, "+ add property"))),
    stepSelect(n.id),
    def?.description ? h("div", { class: "muted", style: { fontSize: "11px" } }, def.description, " — ", h("code", null, fileOf(def))) : null,
    del("block"),
  ];
}

function linkView(l) {
  const p = page();
  const id = linkId(l);
  const dashed = l.style === "dashed";
  const steps = p.steps ?? [];
  return [
    h("div", { class: "sel-head" }, h("div", null, h("div", { class: "t" }, `${l.from} → ${l.to}`), h("div", { class: "k" }, `link · id: ${id}`))),
    h("div", { class: "grid2" },
      field("Style", h("select", { onchange: (e) => edit("style", (it) => { it.style = e.target.value === "solid" ? undefined : e.target.value; }) },
        LINK_STYLES.map((s) => h("option", { value: s, selected: (l.style ?? "solid") === s }, s)))),
      field("Arrows", h("select", { onchange: (e) => edit("arrows", (it) => { it.arrows = e.target.value; }) },
        ARROWS.map((a) => h("option", { value: a, selected: (l.arrows ?? (dashed ? "end" : "both")) === a }, a))))),
    field("Color", swatches(l.color, WIRES, (c) => edit("color", (it) => { it.color = c; }), true)),
    field("Packet flow", h("select", { onchange: (e) => edit("flow", (it) => { it.flow = e.target.value || undefined; }) },
      h("option", { value: "", selected: !l.flow }, "none"),
      Object.entries(FLOWS).map(([k, f]) => h("option", { value: k, selected: l.flow === k }, f.label)))),
    h("div", { class: "grid2" },
      field("Direction", h("select", { onchange: (e) => edit("reverse", (it) => { it.reverse = e.target.value === "rev" || undefined; }) },
        h("option", { value: "fwd", selected: !l.reverse }, `${l.from} → ${l.to}`),
        h("option", { value: "rev", selected: !!l.reverse }, `${l.to} → ${l.from}`))),
      field("Curve (px)", h("input", { type: "number", step: 10, value: l.curve ?? 0, "data-bind": "curve", oninput: (e) => edit("curve", (it) => { it.curve = Number(e.target.value) || undefined; }) }))),
    steps.length && l.flow ? field("Animate in steps", h("div", { class: "chips" }, steps.map((st, i) => {
      const on = !st.flows || st.flows.includes(id);
      return h("button", {
        class: `chip ${on ? "on" : ""}`, title: st.flows ? st.title : `${st.title} (animates every flow)`,
        onclick: () => mutate((_d, pg) => {
          const s = pg.steps[i];
          const all = (pg.links ?? []).filter((x) => x.flow).map(linkId);
          const cur = s.flows ?? all;
          s.flows = on ? cur.filter((f) => f !== id) : [...cur, id];
        }),
      }, i + 1);
    }))) : null,
    h("button", { class: "ghost", onclick: () => edit("swap", (it) => { [it.from, it.to] = [it.to, it.from]; state.sel = { kind: "link", id: linkId(it) }; }) }, "⇄ swap ends"),
    del("link"),
  ];
}

function labelView(lb) {
  return [
    h("div", { class: "sel-head" }, h("div", null, h("div", { class: "t" }, "Label"), h("div", { class: "k" }, `pill · id: ${lb.id}`))),
    field("Text", h("input", { value: lb.text, "data-bind": "text", oninput: (e) => edit("text", (it) => { it.text = e.target.value; }) })),
    h("div", { class: "grid2" },
      idField(lb),
      field("Icon", h("input", { value: lb.icon ?? "", "data-bind": "icon", placeholder: "◉ ♥ ↻ 👤", oninput: (e) => edit("icon", (it) => { it.icon = e.target.value || undefined; }) }))),
    field("Tone", swatches(lb.tone ?? "plain", TONES, (t) => edit("tone", (it) => { it.tone = t === "plain" ? undefined : t; }))),
    field("Position (tile)", tileInputs("at", lb.at, (at) => edit("at", (it) => { it.at = at; }))),
    stepSelect(lb.id),
    del("label"),
  ];
}

function regionView(r) {
  return [
    h("div", { class: "sel-head" }, h("div", null, h("div", { class: "t" }, "Region"), h("div", { class: "k" }, `area · id: ${r.id}`))),
    field("Label", h("input", { value: r.label ?? "", "data-bind": "label", oninput: (e) => edit("label", (it) => { it.label = e.target.value || undefined; }) })),
    idField(r),
    field("Color", swatches(r.color ?? "orange", COLORS, (c) => edit("color", (it) => { it.color = c; }))),
    field("From tile", tileInputs("from", r.from, (v) => edit("from", (it) => { it.from = v; }))),
    field("To tile", tileInputs("to", r.to, (v) => edit("to", (it) => { it.to = v; }))),
    stepSelect(r.id),
    del("region"),
  ];
}

function pageView() {
  const p = page();
  const setPageProp = (key, fn) => mutate((_d, pg) => fn(pg), `page:${key}`);
  return [
    h("h3", null, "Diagram"),
    field("Title", h("input", { value: state.doc.title, "data-bind": "doc-title", oninput: (e) => mutate((d) => { d.title = e.target.value; }, "doc:title") })),
    field("Description", h("textarea", { value: state.doc.description ?? "", "data-bind": "doc-desc", oninput: (e) => mutate((d) => { d.description = e.target.value || undefined; }, "doc:desc") })),
    h("h3", null, "Page", h("span", { class: "muted", style: { textTransform: "none" } }, `id: ${p.id}`)),
    field("Name", h("input", { value: p.name, "data-bind": "page-name", oninput: (e) => setPageProp("name", (pg) => { pg.name = e.target.value; }) })),
    field("KPI cards",
      h("div", { style: { display: "flex", flexDirection: "column", gap: "5px" } },
        (p.kpis ?? []).map((k, i) => h("div", { class: "hrow" },
          h("input", { value: k.label, placeholder: "label", "data-bind": `kpi-l-${i}`, oninput: (e) => setPageProp(`kpi${i}`, (pg) => { pg.kpis[i].label = e.target.value; }) }),
          h("input", { value: k.value, placeholder: "value", "data-bind": `kpi-v-${i}`, oninput: (e) => setPageProp(`kpi${i}`, (pg) => { pg.kpis[i].value = e.target.value; }) }),
          h("button", { class: "x", title: "Remove", onclick: () => mutate((_d, pg) => { pg.kpis.splice(i, 1); if (!pg.kpis.length) delete pg.kpis; }) }, "×"))),
        h("button", { class: "ghost", onclick: () => mutate((_d, pg) => { (pg.kpis ??= []).push({ label: "Metric", value: "—" }); }) }, "+ add KPI"))),
    state.doc.pages.length > 1 ? h("button", {
      class: "btn danger", style: { justifyContent: "center" },
      onclick: () => {
        if (!confirm(`Delete page "${p.name}"? (Undo with ⌘Z)`)) return;
        mutate((d) => { d.pages = d.pages.filter((x) => x.id !== p.id); });
        setPage(state.doc.pages[0].id);
      },
    }, "Delete page") : null,
    h("h3", null, "Shortcuts"),
    h("div", { class: "shortcuts" },
      ...[["V H C R T", "select · pan · connect · region · label"], ["drag empty", "pan (or Space + drag)"], ["⌘ + scroll", "zoom"], ["F", "fit to screen"], ["⌫", "delete selection"], ["⌘D", "duplicate block"], ["arrows", "move 1 tile"], ["⌘Z / ⇧⌘Z", "undo / redo"], ["dbl-click", "edit label"], ["P", "present"], ["[ / ]", "fold left / right panel"], ["hold ⌥", "component palette · drag in"], ["hover ● handle", "click: linked copy · drag: connect"], ["corner drag", "resize block"]]
        .flatMap(([k, v]) => [h("span", { class: "kbd" }, k), h("span", null, v)])),
    h("div", { class: "note" }, "Everything here is saved to ", h("code", null, `diagrams/${state.name}.json`), ". Edit that file (or let an AI agent do it) and the canvas reloads by itself."),
  ];
}
