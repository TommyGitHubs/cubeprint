// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-kms",
  name: "KMS",
  category: "AWS Security",
  description: "AWS KMS encryption keys.",
  defaults: { label: "KMS", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "keys", icon: "key" });
  },
};
