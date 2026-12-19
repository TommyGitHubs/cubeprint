// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-dynamodb",
  name: "DynamoDB",
  category: "AWS",
  description: "Amazon DynamoDB key-value table.",
  defaults: { label: "DynamoDB", color: "blue" },
  props: {
    capacity: { type: "string", default: "on-demand" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "table", icon: "db" });
  },
};
