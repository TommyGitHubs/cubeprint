// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "git-repo",
  name: "Git Repo",
  category: "DevOps",
  description: "Source code repository (generic git host).",
  defaults: { label: "Repo", color: "sand" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "branch" });
  },
};
