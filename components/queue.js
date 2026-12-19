// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "queue",
  name: "Queue",
  category: "Data",
  description: "Message queue (SQS, RabbitMQ).",
  defaults: { label: "Queue", color: "sand" },
  props: {
    retention: { type: "string", default: "4 d" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "queue", icon: "queue" });
  },
};
