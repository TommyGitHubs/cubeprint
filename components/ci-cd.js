// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "ci-cd",
  name: "CI/CD",
  category: "DevOps",
  description: "Build, test and deploy pipeline.",
  defaults: { label: "CI/CD", color: "orange" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "cicd" });
  },
};
