// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "llm",
  name: "LLM",
  category: "AI",
  description: "Large language model endpoint (hosted or self-served).",
  defaults: { label: "LLM", color: "purple" },
  props: { model: { type: "string", default: "" }, context: { type: "string", default: "200k" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "spark" });
  },
};
