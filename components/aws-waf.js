// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-waf",
  name: "AWS WAF",
  category: "AWS Security",
  description: "AWS WAF web application firewall.",
  defaults: { label: "WAF", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "firewall", icon: "wall" });
  },
};
