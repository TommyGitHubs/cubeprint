// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-glue",
  name: "Glue",
  category: "AWS",
  description: "AWS Glue ETL jobs and data catalog.",
  defaults: { label: "Glue", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "etl", icon: "pipeline" });
  },
};
