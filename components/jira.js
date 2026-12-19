// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "jira",
  name: "Jira",
  category: "Atlassian",
  description: "Issue tracker — projects, tickets, sprints.",
  defaults: { label: "Jira", color: "blue" },
  props: {
    project: { type: "string", default: "PROJ" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "issues", icon: "ticket" });
  },
};
