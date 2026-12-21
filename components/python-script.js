// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "python-script",
  name: "Python Script",
  category: "Compute",
  description: "Python file started by another service (python main.py).",
  defaults: { label: "main.py", color: "blue" },
  props: {
    command: { type: "string", default: "python" },
    args: { type: "string", default: "" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: String(node.props?.command ?? "python"), icon: "pyfile" });
  },
};
