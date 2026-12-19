// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "metrics",
  name: "Metrics",
  category: "Observability",
  description: "Metrics store and dashboards (Prometheus / Grafana style).",
  defaults: { label: "Metrics", color: "green" },
  props: { retention: { type: "string", default: "15 d" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "chart" });
  },
};
