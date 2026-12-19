// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "search",
  name: "Search",
  category: "Data",
  description: "Search index.",
  defaults: { label: "Search", color: "blue" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "search" });
  },
};
