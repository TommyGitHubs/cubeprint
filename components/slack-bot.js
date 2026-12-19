// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "slack-bot",
  name: "Slack Bot",
  category: "Slack",
  description: "Slack app / bot user that reads and posts messages.",
  defaults: { label: "Bot", color: "purple" },
  props: {
    scopes: { type: "string", default: "chat:write" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "bot", icon: "bot" });
  },
};
