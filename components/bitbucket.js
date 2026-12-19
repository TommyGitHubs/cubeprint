// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "bitbucket",
  name: "Bitbucket",
  category: "Atlassian",
  description: "Git repository hosting with pull requests and Pipelines CI.",
  defaults: { label: "Bitbucket", color: "blue" },
  props: {
    pipelines: { type: "boolean", default: true },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "repo", icon: "branch" });
  },
};
