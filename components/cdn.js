// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "cdn",
  name: "CDN",
  category: "Network",
  description: "Content delivery network edge cache.",
  defaults: { label: "CDN", color: "purple" },
  props: {
    replicas: { type: "number", default: 1 },
  },
  radius: 54, // wires stop this far from the center
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "globe" });
  },
};
