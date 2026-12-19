// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-lambda",
  name: "Lambda",
  category: "AWS",
  description: "AWS Lambda serverless function.",
  defaults: { label: "Lambda", color: "yellow" },
  props: {
    memoryMb: { type: "number", default: 512 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "function", icon: "lambda" });
  },
};
