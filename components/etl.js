// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "etl",
  name: "ETL Pipeline",
  category: "Data",
  description: "Extract / transform / load job between stores.",
  defaults: { label: "ETL", color: "green" },
  props: { schedule: { type: "string", default: "hourly" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "pipeline" });
  },
};
