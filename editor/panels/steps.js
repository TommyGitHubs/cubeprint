// @ts-check
// Steps tab: author the walkthrough shown in Present mode.
import { h } from "../dom.js";
import { linkId } from "../../iso/schema.js";
import { displayName } from "../registry.js";
import { state, page, mutate, emit } from "../store.js";
import { setMode } from "./present.js";

/** @returns {HTMLElement[]} */
export function stepsView() {
  const p = page();
  const steps = p.steps ?? [];
  const flowLinks = (p.links ?? []).filter((l) => l.flow).map(linkId);
  const name = (id) => displayName(p, id);
  const setStep = (i, key, fn) => mutate((_d, pg) => fn(pg.steps[i]), `step${i}:${key}`);

  return [
    h("h3", null, `Steps on “${p.name}”`,
      h("span", { style: { display: "flex", gap: "6px" } },
        state.step >= 0 ? h("button", { class: "btn small", onclick: () => { state.step = -1; emit(); } }, "Show all") : null,
        steps.length ? h("button", { class: "btn small", onclick: () => setMode("present") }, "▶ Present") : null)),
    h("div", { class: "muted", style: { fontSize: "11px", lineHeight: 1.5 } },
      "Click a step to preview it on the canvas. Blocks added while a step is selected appear at that step. ",
      "Use “Appears at step” in Inspect to move existing blocks."),
    steps.map((s, i) => {
      const on = state.step === i;
      if (!on) {
        return h("div", { class: "step-item", onclick: () => { state.step = i; state.sel = null; emit(); } },
          h("span", { class: "num" }, i + 1),
          h("div", { class: "body" }, h("b", null, s.title), s.body ? h("p", null, s.body.length > 90 ? `${s.body.slice(0, 90)}…` : s.body) : null));
      }
      return h("div", { class: "step-item on" },
        h("span", { class: "num" }, i + 1),
        h("div", { class: "body" },
          h("input", { value: s.title, "data-bind": `s${i}-title`, placeholder: "Title", oninput: (e) => setStep(i, "title", (st) => { st.title = e.target.value; }) }),
          h("input", { value: s.tag ?? "", "data-bind": `s${i}-tag`, placeholder: "Tag (e.g. TRADE-OFF)", oninput: (e) => setStep(i, "tag", (st) => { st.tag = e.target.value || undefined; }) }),
          h("textarea", { value: s.body ?? "", "data-bind": `s${i}-body`, rows: 3, placeholder: "Narration", oninput: (e) => setStep(i, "body", (st) => { st.body = e.target.value || undefined; }) }),
          h("input", { value: s.keyIdea ?? "", "data-bind": `s${i}-key`, placeholder: "Key idea (optional)", oninput: (e) => setStep(i, "key", (st) => { st.keyIdea = e.target.value || undefined; }) }),
          h("div", { class: "lbl" }, "Appears here"),
          h("div", { class: "chips" },
            (s.show ?? []).length ? (s.show ?? []).map((id) => h("span", { class: "chip on" }, `+ ${name(id)}`,
              h("button", { class: "x", title: "Remove from this step", onclick: () => setStep(i, "show", (st) => { st.show = st.show.filter((x) => x !== id); }) }, "×")))
              : h("span", { class: "muted" }, "nothing new")),
          flowLinks.length ? [
            h("div", { class: "lbl" }, "Animated flows ", h("label", { style: { textTransform: "none" } },
              h("input", { type: "checkbox", checked: !s.flows, onchange: (e) => setStep(i, "flows", (st) => { st.flows = e.target.checked ? undefined : []; }) }), " all")),
            s.flows ? h("div", { class: "chips" }, flowLinks.map((id) => h("button", {
              class: `chip ${s.flows?.includes(id) ? "on" : ""}`,
              onclick: () => setStep(i, "flows", (st) => { st.flows = st.flows.includes(id) ? st.flows.filter((f) => f !== id) : [...st.flows, id]; }),
            }, id))) : null,
          ] : null,
          h("div", { class: "hrow", style: { justifyContent: "flex-end" } },
            h("button", { class: "ghost", disabled: i === 0, title: "Move up", onclick: () => move(i, -1) }, "↑"),
            h("button", { class: "ghost", disabled: i === steps.length - 1, title: "Move down", onclick: () => move(i, 1) }, "↓"),
            h("button", { class: "ghost", onclick: () => { mutate((_d, pg) => { pg.steps.splice(i, 1); if (!pg.steps.length) delete pg.steps; }); state.step = -1; emit(); } }, "Delete"))));
    }),
    h("button", {
      class: "btn primary", style: { justifyContent: "center" },
      onclick: () => {
        mutate((_d, pg) => { (pg.steps ??= []).push({ title: `Step ${(pg.steps?.length ?? 0) + 1}`, show: [] }); });
        state.step = (page().steps?.length ?? 1) - 1;
        emit();
      },
    }, "+ Add step"),
  ];
}

function move(i, d) {
  mutate((_d, pg) => {
    const [s] = pg.steps.splice(i, 1);
    pg.steps.splice(i + d, 0, s);
  });
  state.step = i + d;
  emit();
}
