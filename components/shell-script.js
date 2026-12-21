// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "shell-script",
  name: "Shell Script",
  category: "Compute",
  description: "Shell script started by another service or a cron job (bash run.sh).",
  defaults: { label: "run.sh", color: "sand" },
  props: {
    command: { type: "string", default: "bash" },
    args: { type: "string", default: "" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: String(node.props?.command ?? "bash"), icon: "terminal" });
  },
};
