// @ts-check
// Present mode: step bar under the canvas + narration on the right.
import { h, render } from "../dom.js";
import { displayName } from "../registry.js";
import { state, page, emit } from "../store.js";
import { fit } from "../canvas.js";

/** @param {"design"|"present"} mode */
export function setMode(mode) {
  state.mode = mode;
  state.sel = null;
  state.connectFrom = null;
  state.tool = "select";
  state.step = mode === "present" && page().steps?.length ? 0 : -1;
  emit();
  requestAnimationFrame(fit);
}

/** @param {number} i */
export function goStep(i) {
  const n = page().steps?.length ?? 0;
  if (!n) return;
  state.step = Math.max(0, Math.min(n - 1, i));
  emit();
}

/** @param {HTMLElement} root */
export function renderStepbar(root) {
  const steps = page().steps ?? [];
  if (state.mode !== "present") return render(root);
  if (!steps.length) return render(root, h("div", { class: "muted" }, "This page has no steps — add some in the Steps tab."));
  render(root, h("div", { class: "row" }, steps.map((s, i) =>
    h("button", { class: `step ${i === state.step ? "on" : i > state.step ? "todo" : ""}`, onclick: () => goStep(i) }, h("b", null, i + 1), s.title))));
}

/** @param {HTMLElement} root */
export function renderNarration(root) {
  if (state.mode !== "present") return render(root);
  const p = page();
  const steps = p.steps ?? [];
  const s = steps[state.step];
  if (!s) {
    return render(root,
      h("h2", null, p.name),
      h("p", null, state.doc.description ?? ""),
      h("p", { class: "muted" }, "No steps on this page. Everything is shown at once."));
  }
  const next = steps[state.step + 1];
  const name = (id) => displayName(p, id);
  render(root,
    s.tag ? h("span", { class: "tag" }, s.tag) : null,
    h("div", { class: "muted", style: { fontSize: "11px" } }, `STEP ${state.step + 1} / ${steps.length} · ${p.name}`),
    h("h2", null, s.title),
    s.body ? h("p", null, s.body) : null,
    s.keyIdea ? h("div", { class: "note" }, h("b", null, "✦ Key idea"), h("br"), s.keyIdea) : null,
    (s.show?.length || s.flows?.length) ? h("div", { class: "lbl" }, "What changed") : null,
    h("div", { class: "diff" },
      (s.show ?? []).map((id) => h("span", null, `+ ${name(id)}`)),
      (s.flows ?? []).map((id) => h("span", { class: "anim" }, `● ${id}`))),
    h("div", { class: "nav" },
      h("button", { class: "btn", disabled: state.step === 0, onclick: () => goStep(state.step - 1) }, "← Back"),
      h("button", { class: "btn primary", disabled: !next, onclick: () => goStep(state.step + 1) }, next ? `Next: ${next.title} →` : "End")),
    h("div", { class: "muted", style: { fontSize: "10.5px", textAlign: "center" } }, "← → step · Esc exit"),
  );
}
