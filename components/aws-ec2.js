// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-ec2",
  name: "EC2",
  category: "AWS",
  description: "Amazon EC2 virtual machines.",
  defaults: { label: "EC2", color: "orange" },
  props: {
    instanceType: { type: "string", default: "m7g.large" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "compute", icon: "server" });
  },
};
