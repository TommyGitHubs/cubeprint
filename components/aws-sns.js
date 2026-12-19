// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-sns",
  name: "SNS",
  category: "AWS",
  description: "Amazon SNS pub/sub topic — fans one message out to many subscribers.",
  defaults: { label: "SNS", color: "red" },
  props: {
    subscribers: { type: "number", default: 3 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "topic", icon: "fanout" });
  },
};
