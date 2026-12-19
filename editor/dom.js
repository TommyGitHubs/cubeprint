// @ts-check
// Tiny DOM helpers so panels stay short and readable.

/**
 * h("div", {class: "x", onclick: fn}, child, "text", [more])
 * - attrs starting with "on" become event listeners
 * - `style` may be an object
 * - null / false children are skipped
 * @param {string} tag
 * @param {Record<string, any> | null} [attrs]
 * @param {...any} children
 * @returns {HTMLElement}
 */
export function h(tag, attrs, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") Object.assign(n.style, v);
    else if (k === "value") /** @type {HTMLInputElement} */ (n).value = v;
    else if (k === "checked") /** @type {HTMLInputElement} */ (n).checked = !!v;
    else if (k === "html") n.innerHTML = v;
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  append(n, children);
  return n;
}

function append(n, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(n, c);
    else n.append(c instanceof Node ? c : String(c));
  }
}

/**
 * Replace a container's children, keeping keyboard focus (and caret) on the
 * element with the same data-bind, so typing in a field is never interrupted.
 * @param {HTMLElement} container
 * @param {...any} children
 */
export function render(container, ...children) {
  const active = /** @type {HTMLInputElement | null} */ (document.activeElement);
  const bind = active && container.contains(active) ? active.dataset.bind : undefined;
  const sel = bind && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
  const scroll = container.scrollTop;
  container.replaceChildren();
  append(container, children);
  container.scrollTop = scroll;
  if (bind) {
    const again = /** @type {HTMLInputElement | null} */ (container.querySelector(`[data-bind="${CSS.escape(bind)}"]`));
    if (again) {
      again.focus();
      if (sel && again.setSelectionRange) try { again.setSelectionRange(sel[0], sel[1]); } catch { /* not a text field */ }
    }
  }
}

/** Escape text for innerHTML. @param {string} s */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** Download a text file. */
export function download(name, text, type = "image/svg+xml") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
