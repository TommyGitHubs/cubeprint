// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-cloudfront",
  name: "CloudFront",
  category: "AWS Network",
  description: "Amazon CloudFront CDN edge.",
  defaults: { label: "CloudFront", color: "purple" },
  props: {
    priceClass: { type: "string", default: "All" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "cdn", icon: "globe" });
  },
};
