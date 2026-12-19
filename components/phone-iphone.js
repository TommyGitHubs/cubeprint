// @ts-check
import { pedestal, phoneBack, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "phone-iphone",
  name: "iPhone",
  category: "Clients",
  description: "iPhone client on a pedestal, seen from the back (camera layout). Label in a pill below.",
  defaults: { label: "iPhone", color: "sand" },
  props: {
    os: { type: "string", default: "iOS 18" },
  },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    phoneBack(g, 0, top - 2, "iphone");
    if (node.label) pill(g, 0, 62, node.label, { icon: "👤" });
  },
};
