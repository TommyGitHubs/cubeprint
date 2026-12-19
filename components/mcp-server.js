// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "mcp-server",
  name: "MCP / Tool Server",
  category: "AI",
  description: "Tool server the model or agent can call (MCP, function calling).",
  defaults: { label: "MCP\nServer", color: "green" },
  props: { tools: { type: "number", default: 8 } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "tool" });
  },
};
