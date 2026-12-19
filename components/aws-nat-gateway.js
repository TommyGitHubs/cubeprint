// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-nat-gateway",
  name: "NAT Gateway",
  category: "AWS Network",
  description: "NAT gateway for private-subnet egress.",
  defaults: { label: "NAT\nGateway", color: "purple" },
  props: {
    azs: { type: "number", default: 2 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "nat", icon: "nat" });
  },
};
