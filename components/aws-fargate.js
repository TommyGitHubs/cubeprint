// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-fargate",
  name: "Fargate",
  category: "AWS",
  description: "AWS Fargate serverless containers (ECS / EKS tasks).",
  defaults: { label: "Fargate", color: "orange" },
  props: {
    vcpu: { type: "string", default: "0.5" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "serverless", icon: "container" });
  },
};
