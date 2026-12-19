// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "vector-db",
  name: "Vector DB",
  category: "AI",
  description: "Vector database for similarity search (RAG retrieval). Label in a pill to the right.",
  defaults: { label: "vector db", color: "purple" },
  props: { dims: { type: "number", default: 1024 }, index: { type: "string", default: "HNSW" } },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "vector" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "✦" });
  },
};
