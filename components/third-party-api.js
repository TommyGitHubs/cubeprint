// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "third-party-api",
  name: "Third-party API",
  category: "External",
  description: "An external API outside your system boundary.",
  defaults: { label: "Partner\nAPI", color: "sand" },
  props: { sla: { type: "string", default: "99.9%" } },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "external", icon: "cloud" });
  },
};
