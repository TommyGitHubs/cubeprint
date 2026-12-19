// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-cognito",
  name: "Cognito",
  category: "AWS Security",
  description: "Amazon Cognito user pools / sign-in.",
  defaults: { label: "Cognito", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "user pool", icon: "idcard" });
  },
};
