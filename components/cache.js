// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "cache",
  name: "Cache",
  category: "Data",
  description: "In-memory cache (Redis, Memcached).",
  defaults: { label: "Cache", color: "green" },
  props: {
    ttl: { type: "string", default: "60 s" },
  },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "bolt" });
  },
};
