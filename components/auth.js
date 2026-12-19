// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "auth",
  name: "Auth",
  category: "Network",
  description: "Authentication / identity service.",
  defaults: { label: "Auth", color: "red" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "lock" });
  },
};
