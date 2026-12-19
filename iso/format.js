// @ts-check
// Stable, diff-friendly JSON: small objects/arrays stay on one line, so each
// node / link / step is one line in the file (easy for humans and AI to edit).

const WIDTH = 140;

/** @param {any} value @returns {string} */
export function formatJSON(value) {
  return fmt(value, "") + "\n";
}

function fmt(v, indent) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (!hasDeep(v)) {
    const one = spaced("", v);
    if (one.length + indent.length <= WIDTH) return one;
  }
  const inner = indent + "  ";
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    return "[\n" + v.map((x) => inner + fmt(x, inner)).join(",\n") + "\n" + indent + "]";
  }
  const keys = Object.keys(v).filter((k) => v[k] !== undefined);
  if (!keys.length) return "{}";
  return "{\n" + keys.map((k) => inner + JSON.stringify(k) + ": " + fmt(v[k], inner)).join(",\n") + "\n" + indent + "}";
}

/** Objects containing arrays of objects are never flattened (pages, steps lists...). */
function hasDeep(v) {
  return Object.values(v).some((x) => Array.isArray(x) && x.some((y) => y && typeof y === "object" && !Array.isArray(y)));
}

/** Re-serialize a one-liner with spaces after : and , for readability. */
function spaced(_flat, v) {
  if (Array.isArray(v)) return "[" + v.map((x) => spaced("", x)).join(", ") + "]";
  if (v && typeof v === "object") {
    const parts = Object.keys(v).filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ": " + spaced("", v[k]));
    return "{ " + parts.join(", ") + " }";
  }
  return JSON.stringify(v);
}
