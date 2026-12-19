// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "ai-agent",
  name: "AI Agent",
  category: "AI",
  description: "Agent loop: plans, calls tools, observes, repeats.",
  defaults: { label: "AI Agent", color: "orange" },
  props: { maxSteps: { type: "number", default: 20 } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "agent" });
  },
};
