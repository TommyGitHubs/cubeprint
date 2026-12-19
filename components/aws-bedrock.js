// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-bedrock",
  name: "Bedrock",
  category: "AWS",
  description: "Amazon Bedrock foundation models (LLM API).",
  defaults: { label: "Bedrock", color: "green" },
  props: {
    model: { type: "string", default: "" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "llm", icon: "spark" });
  },
};
