// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "gateway",
  name: "Gateway",
  category: "Compute",
  description: "Edge / connection gateway holding client connections.",
  defaults: { label: "Gateway", color: "orange" },
  props: {
    connections: { type: "string", default: "200k" },
  },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "gateway" });
  },
};
