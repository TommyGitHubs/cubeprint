// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "secrets-vault",
  name: "Secrets Vault",
  category: "Security",
  description: "Secrets manager for keys, tokens and passwords.",
  defaults: { label: "Vault", color: "purple" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "vault" });
  },
};
