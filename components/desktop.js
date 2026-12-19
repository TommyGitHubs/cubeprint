// @ts-check
import { pedestal, monitor, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "desktop",
  name: "Desktop",
  category: "Clients",
  description: "Desktop / browser client. Label in a pill below.",
  defaults: { label: "Browser", color: "sand" },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    monitor(g, 0, top + 4);
    if (node.label) pill(g, 0, 62, node.label, { icon: "👤" });
  },
};
