// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-route53",
  name: "Route 53",
  category: "AWS Network",
  description: "Amazon Route 53 DNS and health-checked routing.",
  defaults: { label: "Route 53", color: "purple" },
  props: {
    ttl: { type: "string", default: "60 s" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "dns", icon: "sign" });
  },
};
