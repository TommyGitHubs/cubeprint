// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "waf",
  name: "WAF / Firewall",
  category: "Network",
  description: "Web application firewall or network firewall at the edge.",
  defaults: { label: "WAF", color: "red" },
  props: { rules: { type: "number", default: 120 } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "wall" });
  },
};
