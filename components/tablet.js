// @ts-check
import { pedestal, tablet, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "tablet",
  name: "Tablet",
  category: "Clients",
  description: "Tablet client (iPad / Android tablet). Label in a pill below.",
  defaults: { label: "Tablet", color: "sand" },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    tablet(g, 0, top + 2);
    if (node.label) pill(g, 0, 62, node.label, { icon: "👤" });
  },
};
