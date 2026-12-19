// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "slack-channel",
  name: "Slack Channel",
  category: "Slack",
  description: "Slack channel where messages and alerts land.",
  defaults: { label: "#alerts", color: "purple" },
  props: {
    private: { type: "boolean", default: false },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "channel", icon: "channel" });
  },
};
