// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "data-lake",
  name: "Data Lake",
  category: "Data",
  description: "Raw data lake on object storage (Parquet, Iceberg). Label in a pill to the right.",
  defaults: { label: "data lake", color: "green" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "lake" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "≈" });
  },
};
