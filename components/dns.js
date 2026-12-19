// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "dns",
  name: "DNS",
  category: "Network",
  description: "Domain name resolution (DNS resolver / zone).",
  defaults: { label: "DNS", color: "yellow" },
  props: { ttl: { type: "string", default: "300 s" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "dns" });
  },
};
