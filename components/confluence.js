// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "confluence",
  name: "Confluence",
  category: "Atlassian",
  description: "Team wiki — spaces and pages.",
  defaults: { label: "Confluence", color: "blue" },
  props: {
    space: { type: "string", default: "ENG" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "wiki", icon: "page" });
  },
};
