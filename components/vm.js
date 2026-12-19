// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "vm",
  name: "Virtual Machine",
  category: "Compute",
  description: "Virtual machine / VPS instance.",
  defaults: { label: "VM", color: "sand" },
  props: { size: { type: "string", default: "4 vCPU \u00b7 16 GB" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "vm" });
  },
};
