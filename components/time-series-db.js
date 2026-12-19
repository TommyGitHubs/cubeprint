// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "time-series-db",
  name: "Time-Series DB",
  category: "Data",
  description: "Time-series database for metrics and events. Label in a pill to the right.",
  defaults: { label: "time series", color: "yellow" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "chart" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "⏱" });
  },
};
