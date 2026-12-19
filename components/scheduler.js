// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "scheduler",
  name: "Scheduler",
  category: "Compute",
  description: "Cron / scheduled job trigger.",
  defaults: { label: "Scheduler", color: "yellow" },
  props: { cron: { type: "string", default: "*/5 * * * *" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "clock" });
  },
};
