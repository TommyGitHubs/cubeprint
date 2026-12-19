// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-global-accelerator",
  name: "Global Accelerator",
  category: "AWS Network",
  description: "AWS Global Accelerator anycast entry points.",
  defaults: { label: "Global\nAccelerator", color: "purple" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "anycast", icon: "bolt" });
  },
};
