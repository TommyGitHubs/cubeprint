// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-eventbridge",
  name: "EventBridge",
  category: "AWS",
  description: "Amazon EventBridge event bus — routes events to targets by rules.",
  defaults: { label: "EventBridge", color: "red" },
  props: {
    rules: { type: "number", default: 5 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "bus", icon: "bus" });
  },
};
