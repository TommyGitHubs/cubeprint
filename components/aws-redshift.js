// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-redshift",
  name: "Redshift",
  category: "AWS",
  description: "Amazon Redshift data warehouse.",
  defaults: { label: "Redshift", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "warehouse", icon: "warehouse" });
  },
};
