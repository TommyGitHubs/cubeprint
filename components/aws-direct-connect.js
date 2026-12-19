// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-direct-connect",
  name: "Direct Connect",
  category: "AWS Network",
  description: "AWS Direct Connect dedicated link to on-prem.",
  defaults: { label: "Direct\nConnect", color: "purple" },
  props: {
    bandwidth: { type: "string", default: "10 Gbps" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "dx", icon: "plug" });
  },
};
