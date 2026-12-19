// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "container",
  name: "Container / Pod",
  category: "Compute",
  description: "Container or Kubernetes pod.",
  defaults: { label: "Pod", color: "blue" },
  props: { replicas: { type: "number", default: 3 } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "container" });
  },
};
