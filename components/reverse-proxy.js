// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "reverse-proxy",
  name: "Reverse Proxy",
  category: "Network",
  description: "Reverse proxy in front of services (Nginx, Envoy).",
  defaults: { label: "Proxy", color: "sand" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "proxy" });
  },
};
