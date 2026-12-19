// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "api",
  name: "API",
  category: "Network",
  description: "Public API / edge endpoint.",
  defaults: { label: "API", color: "blue" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "globe" });
  },
};
