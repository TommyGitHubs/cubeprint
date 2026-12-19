// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "graph-db",
  name: "Graph DB",
  category: "Data",
  description: "Graph database (Neo4j, Neptune). Label in a pill to the right.",
  defaults: { label: "graph db", color: "red" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "graph" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "◇" });
  },
};
