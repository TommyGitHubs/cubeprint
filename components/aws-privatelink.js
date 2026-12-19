// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-privatelink",
  name: "PrivateLink",
  category: "AWS Network",
  description: "VPC interface endpoint via AWS PrivateLink.",
  defaults: { label: "PrivateLink", color: "purple" },
  props: {
    service: { type: "string", default: "s3" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "endpoint", icon: "link" });
  },
};
