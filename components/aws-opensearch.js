// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-opensearch",
  name: "OpenSearch",
  category: "AWS",
  description: "Amazon OpenSearch Service (search / log analytics).",
  defaults: { label: "OpenSearch", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "search", icon: "search" });
  },
};
