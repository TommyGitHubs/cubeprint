// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "service",
  name: "Service",
  category: "Compute",
  description: "Stateless application service.",
  defaults: { label: "Service", color: "blue" },
  props: {
    replicas: { type: "number", default: 3 },
  },
  radius: 60,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "server", w: 120, h: 60, d: 26 });
  },
};
