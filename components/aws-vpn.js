// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-vpn",
  name: "Site-to-Site VPN",
  category: "AWS Network",
  description: "AWS Site-to-Site VPN (IPsec tunnels).",
  defaults: { label: "VPN", color: "purple" },
  props: {
    tunnels: { type: "number", default: 2 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "ipsec", icon: "shield" });
  },
};
