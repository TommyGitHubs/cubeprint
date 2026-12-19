// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "stream",
  name: "Stream",
  category: "Data",
  description: "Event stream / log (Kafka, Kinesis).",
  defaults: { label: "Stream", color: "orange" },
  props: {
    partitions: { type: "number", default: 12 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "stream", icon: "stream" });
  },
};
