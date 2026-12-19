// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "slack-workflow",
  name: "Slack Workflow",
  category: "Slack",
  description: "Workflow Builder automation.",
  defaults: { label: "Workflow", color: "purple" },
  props: {
    trigger: { type: "string", default: "on message" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "workflow", icon: "workflow" });
  },
};
