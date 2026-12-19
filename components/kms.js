// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "kms",
  name: "KMS",
  category: "Security",
  description: "Key management service (encryption keys).",
  defaults: { label: "KMS", color: "yellow" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "key" });
  },
};
