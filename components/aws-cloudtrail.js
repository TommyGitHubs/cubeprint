// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-cloudtrail",
  name: "CloudTrail",
  category: "AWS",
  description: "AWS CloudTrail API audit log.",
  defaults: { label: "CloudTrail", color: "sand" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "audit", icon: "logs" });
  },
};
