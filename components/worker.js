// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "worker",
  name: "Worker",
  category: "Compute",
  description: "Background job worker.",
  defaults: { label: "Worker", color: "purple" },
  props: {
    replicas: { type: "number", default: 2 },
  },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "cog" });
  },
};
