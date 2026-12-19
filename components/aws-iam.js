// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-iam",
  name: "IAM",
  category: "AWS Security",
  description: "AWS IAM roles and policies.",
  defaults: { label: "IAM", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "roles", icon: "user" });
  },
};
