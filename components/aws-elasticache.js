// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-elasticache",
  name: "ElastiCache",
  category: "AWS",
  description: "Amazon ElastiCache in-memory cache (Redis / Valkey / Memcached).",
  defaults: { label: "ElastiCache", color: "blue" },
  props: {
    engine: { type: "string", default: "redis" },
    nodes: { type: "number", default: 3 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "cache", icon: "bolt" });
  },
};
