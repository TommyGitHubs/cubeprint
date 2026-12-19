// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "embedding",
  name: "Embedding",
  category: "AI",
  description: "Embedding model: text / images → vectors.",
  defaults: { label: "Embedding", color: "blue" },
  props: { dims: { type: "number", default: 1024 } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "embed" });
  },
};
