// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "email-sms",
  name: "Email / SMS",
  category: "External",
  description: "Email or SMS delivery provider.",
  defaults: { label: "Email\nSMS", color: "yellow" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "external", icon: "mail" });
  },
};
