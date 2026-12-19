// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "kv-store",
  name: "Key-Value Store",
  category: "Data",
  description: "Key-value database (DynamoDB, etcd, Redis persistence). Label in a pill to the right.",
  defaults: { label: "kv store", color: "orange" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "kv" });
    if (node.label) pill(g, 34 + node.label.length * 3.5 + 18, -44, node.label, { icon: "⇢" });
  },
};
