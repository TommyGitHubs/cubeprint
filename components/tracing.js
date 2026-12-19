// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "tracing",
  name: "Tracing",
  category: "Observability",
  description: "Distributed tracing collector (spans across services).",
  defaults: { label: "Tracing", color: "purple" },
  props: { sampling: { type: "string", default: "10%" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "trace" });
  },
};
