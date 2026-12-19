// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-appsync",
  name: "AppSync",
  category: "AWS",
  description: "AWS AppSync managed GraphQL API.",
  defaults: { label: "AppSync", color: "red" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "graphql", icon: "graph" });
  },
};
