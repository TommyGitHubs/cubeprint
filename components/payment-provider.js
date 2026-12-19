// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "payment-provider",
  name: "Payment Provider",
  category: "External",
  description: "External payment processor (cards, wallets, payouts).",
  defaults: { label: "Payments", color: "green" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "external", icon: "card" });
  },
};
