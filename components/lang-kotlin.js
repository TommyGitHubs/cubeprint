// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "lang-kotlin",
  name: "Kotlin",
  category: "Languages",
  description: "Kotlin programming language. Set the version property to print it on the block.",
  defaults: { label: "Kotlin", color: "purple" },
  props: {
    version: { type: "string", default: "" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: String(node.props?.version ?? ""), icon: "lang-kt" });
  },
};
