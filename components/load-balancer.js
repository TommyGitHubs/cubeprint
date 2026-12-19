// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "load-balancer",
  name: "Load Balancer",
  category: "Network",
  description: "L4/L7 load balancer.",
  defaults: { label: "LB", color: "sand" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "lb" });
  },
};
