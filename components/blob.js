// @ts-check
import { cylinder, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "blob",
  name: "Blob Storage",
  category: "Data",
  description: "Object storage (S3, GCS).",
  defaults: { label: "blob store", color: "sand" },
  radius: 40,
  lift: 26,
  render(g, node) {
    cylinder(g, { color: node.color, icon: "file", rx: 30, hgt: 36 });
    if (node.label) pill(g, 30 + node.label.length * 3.5 + 18, -36, node.label, { icon: "▤" });
  },
};
