// @ts-check
import { pedestal, person, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "user",
  name: "User",
  category: "Clients",
  description: "A person / actor using the system. Label in a pill below.",
  defaults: { label: "User", color: "blue" },
  radius: 44,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { w: 40, d: 8, color: "sand" });
    person(g, 0, top + 4, node.color);
    if (node.label) pill(g, 0, 40, node.label, { icon: "👤" });
  },
};
