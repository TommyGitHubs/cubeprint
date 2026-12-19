// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-internet-gateway",
  name: "Internet Gateway",
  category: "AWS Network",
  description: "VPC internet gateway.",
  defaults: { label: "Internet\nGateway", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "igw", icon: "arch" });
  },
};
