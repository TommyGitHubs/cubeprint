// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "data-warehouse",
  name: "Data Warehouse",
  category: "Data",
  description: "Analytics warehouse (BigQuery, Snowflake, Redshift). Label in a pill to the right.",
  defaults: { label: "warehouse", color: "blue" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "warehouse" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "▦" });
  },
};
