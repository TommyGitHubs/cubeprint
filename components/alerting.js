// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "alerting",
  name: "Alerting",
  category: "Observability",
  description: "Alert manager / on-call paging.",
  defaults: { label: "Alerts", color: "red" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "siren" });
  },
};
