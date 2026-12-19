// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-transit-gateway",
  name: "Transit Gateway",
  category: "AWS Network",
  description: "AWS Transit Gateway hub joining VPCs and VPNs.",
  defaults: { label: "Transit\nGateway", color: "purple" },
  props: {
    attachments: { type: "number", default: 4 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "tgw", icon: "hub" });
  },
};
