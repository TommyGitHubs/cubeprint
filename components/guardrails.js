// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "guardrails",
  name: "Guardrails",
  category: "AI",
  description: "Input / output safety filter around a model.",
  defaults: { label: "Guardrails", color: "red" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "guard" });
  },
};
