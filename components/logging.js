// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "logging",
  name: "Logging",
  category: "Observability",
  description: "Centralized log aggregation and search.",
  defaults: { label: "Logs", color: "sand" },
  props: { retention: { type: "string", default: "30 d" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "logs" });
  },
};
