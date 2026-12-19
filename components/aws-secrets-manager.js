// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-secrets-manager",
  name: "Secrets Manager",
  category: "AWS Security",
  description: "AWS Secrets Manager.",
  defaults: { label: "Secrets\nManager", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "secrets", icon: "vault" });
  },
};
