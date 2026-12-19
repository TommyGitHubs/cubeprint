// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-cloudwatch",
  name: "CloudWatch",
  category: "AWS",
  description: "Amazon CloudWatch metrics, logs and alarms.",
  defaults: { label: "CloudWatch", color: "sand" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "metrics", icon: "chart" });
  },
};
