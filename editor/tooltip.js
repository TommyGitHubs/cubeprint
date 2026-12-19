// @ts-check
// Hover tooltips with a name and a description, for icon buttons.
//
//   h("button", { "data-tip": "New folder", "data-tip-desc": "Group diagrams…", "aria-label": "New folder" }, …)
//
// One floating box for the whole page; shown after a short delay on hover or keyboard focus,
// placed below the element (above if there is no room) and kept inside the window.

const DELAY = 300;

let box = /** @type {HTMLDivElement | null} */ (null);
let current = /** @type {Element | null} */ (null);
let timer = 0;

function hide() {
  clearTimeout(timer);
  current = null;
  box?.classList.remove("show");
}

/** @param {Element} target */
function show(target) {
  if (!box || !target.isConnected) return;
  const title = target.getAttribute("data-tip") ?? "";
  const desc = target.getAttribute("data-tip-desc");
  box.replaceChildren();
  const t = document.createElement("strong");
  t.textContent = title;
  box.append(t);
  if (desc) {
    const d = document.createElement("span");
    d.textContent = desc;
    box.append(d);
  }
  box.classList.add("show");
  const r = target.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const gap = 8;
  let top = r.bottom + gap;
  if (top + b.height > window.innerHeight - 4) top = r.top - gap - b.height;
  const left = Math.min(Math.max(4, r.left + r.width / 2 - b.width / 2), window.innerWidth - b.width - 4);
  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
}

/** @param {EventTarget | null} t */
const tipOf = (t) => (t instanceof Element ? t.closest("[data-tip]") : null);

/** @param {Element | null} el */
function enter(el) {
  if (el === current) return;
  hide();
  if (!el) return;
  current = el;
  timer = window.setTimeout(() => current === el && show(el), DELAY);
}

export function mountTooltip() {
  box = document.createElement("div");
  box.className = "tip";
  box.setAttribute("role", "tooltip");
  document.body.append(box);
  document.addEventListener("pointerover", (e) => enter(tipOf(e.target)));
  document.addEventListener("pointerout", (e) => {
    if (current && !current.contains(/** @type {Node | null} */ (e.relatedTarget))) hide();
  });
  document.addEventListener("focusin", (e) => enter(tipOf(e.target)));
  document.addEventListener("focusout", hide);
  document.addEventListener("pointerdown", hide, true);
  document.addEventListener("keydown", (e) => e.key === "Escape" && hide());
  window.addEventListener("scroll", hide, true);
}
