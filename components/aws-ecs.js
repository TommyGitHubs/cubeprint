// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-ecs",
  name: "ECS / Fargate",
  category: "AWS",
  description: "Amazon ECS containers on Fargate or EC2 (use for EKS too).",
  defaults: { label: "ECS", color: "orange" },
  props: {
    tasks: { type: "number", default: 4 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "fargate", icon: "container" });
  },
};
