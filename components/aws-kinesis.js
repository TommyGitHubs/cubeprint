// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-kinesis",
  name: "Kinesis",
  category: "AWS",
  description: "Amazon Kinesis Data Streams — ordered, replayable event stream.",
  defaults: { label: "Kinesis", color: "purple" },
  props: {
    shards: { type: "number", default: 4 },
    retention: { type: "string", default: "24 h" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "stream", icon: "stream" });
  },
};
