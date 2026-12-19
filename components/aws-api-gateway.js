// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-api-gateway",
  name: "API Gateway",
  category: "AWS Network",
  description: "Amazon API Gateway (REST / HTTP / WebSocket).",
  defaults: { label: "API\nGateway", color: "purple" },
  props: {
    kind: { type: "string", default: "HTTP" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "api", icon: "gateway" });
  },
};
