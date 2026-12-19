// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-sqs",
  name: "SQS",
  category: "AWS",
  description: "Amazon SQS message queue.",
  defaults: { label: "SQS", color: "red" },
  props: {
    retention: { type: "string", default: "4 d" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "queue", icon: "queue" });
  },
};
