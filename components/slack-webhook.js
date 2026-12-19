// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "slack-webhook",
  name: "Slack Webhook",
  category: "Slack",
  description: "Incoming webhook that posts into a channel.",
  defaults: { label: "Webhook", color: "purple" },
  props: {
    channel: { type: "string", default: "#alerts" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "webhook", icon: "webhook" });
  },
};
