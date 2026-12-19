// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "xray",
  name: "Xray",
  category: "Atlassian",
  description: "Xray test management for Jira — test cases, plans and executions.",
  defaults: { label: "Xray", color: "green" },
  props: {
    testPlan: { type: "string", default: "PROJ-TP-1" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "tests", icon: "test" });
  },
};
