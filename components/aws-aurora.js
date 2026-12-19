// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-aurora",
  name: "Aurora",
  category: "AWS",
  description: "Amazon Aurora (MySQL / Postgres compatible, serverless v2).",
  defaults: { label: "Aurora", color: "blue" },
  props: {
    engine: { type: "string", default: "postgres" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "database", icon: "db" });
  },
};
