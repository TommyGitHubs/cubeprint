// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-rds",
  name: "RDS",
  category: "AWS",
  description: "Amazon RDS / Aurora relational database (Postgres, MySQL…).",
  defaults: { label: "RDS", color: "blue" },
  props: {
    engine: { type: "string", default: "postgres" },
    multiAz: { type: "boolean", default: true },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "database", icon: "db" });
  },
};
