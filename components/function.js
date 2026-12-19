// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "function",
  name: "Function",
  category: "Compute",
  description: "Serverless function.",
  defaults: { label: "Function", color: "yellow" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "lambda" });
  },
};
