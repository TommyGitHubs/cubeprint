// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-ses",
  name: "SES",
  category: "AWS",
  description: "Amazon SES email sending.",
  defaults: { label: "SES", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "email", icon: "mail" });
  },
};
