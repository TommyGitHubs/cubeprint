// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "registry",
  name: "Registry",
  category: "Data",
  description: "Lookup table / session registry.",
  defaults: { label: "Sessions", color: "green" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "sign" });
  },
};
