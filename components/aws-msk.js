// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-msk",
  name: "MSK",
  category: "AWS",
  description: "Amazon MSK managed Kafka.",
  defaults: { label: "MSK", color: "purple" },
  props: {
    partitions: { type: "number", default: 12 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "kafka", icon: "topic" });
  },
};
