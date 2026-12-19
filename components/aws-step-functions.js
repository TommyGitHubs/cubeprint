// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-step-functions",
  name: "Step Functions",
  category: "AWS",
  description: "AWS Step Functions state machine / workflow.",
  defaults: { label: "Step\nFunctions", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "workflow", icon: "workflow" });
  },
};
