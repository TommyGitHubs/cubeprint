// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-elb",
  name: "ELB",
  category: "AWS Network",
  description: "Elastic Load Balancing (ALB / NLB).",
  defaults: { label: "ELB", color: "purple" },
  props: {
    kind: { type: "string", default: "ALB" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "balancer", icon: "lb" });
  },
};
