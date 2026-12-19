// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-athena",
  name: "Athena",
  category: "AWS",
  description: "Amazon Athena serverless SQL over S3.",
  defaults: { label: "Athena", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "query", icon: "query" });
  },
};
