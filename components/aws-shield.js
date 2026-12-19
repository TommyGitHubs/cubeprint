// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-shield",
  name: "Shield",
  category: "AWS Security",
  description: "AWS Shield DDoS protection.",
  defaults: { label: "Shield", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "ddos", icon: "shield" });
  },
};
