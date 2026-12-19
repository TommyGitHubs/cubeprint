// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "database",
  name: "Database",
  category: "Data",
  description: "Durable database. Label is drawn in a pill to the right.",
  defaults: { label: "database", color: "purple" },
  props: {
    engine: { type: "string", default: "Postgres" },
  },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "db" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "▤" });
  },
};
