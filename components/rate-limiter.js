// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "rate-limiter",
  name: "Rate Limiter",
  category: "Network",
  description: "Throttles requests per client / key.",
  defaults: { label: "Rate\nLimiter", color: "orange" },
  props: { limit: { type: "string", default: "100 req/s" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "gauge" });
  },
};
