// @ts-check
import { pedestal, phone, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "phone",
  name: "Phone",
  category: "Clients",
  description: "Mobile client on a pedestal. Label in a pill below.",
  defaults: { label: "User", color: "sand" },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    phone(g, 0, top - 2);
    if (node.label) pill(g, 0, 62, node.label, { icon: "👤" });
  },
};
