// @ts-check
import { pedestal, phoneBack, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "phone-android",
  name: "Android",
  category: "Clients",
  description: "Android client on a pedestal, seen from the back (camera layout). Label in a pill below.",
  defaults: { label: "Android", color: "sand" },
  props: {
    os: { type: "string", default: "Android 15" },
  },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    phoneBack(g, 0, top - 2, "android");
    if (node.label) pill(g, 0, 62, node.label, { icon: "👤" });
  },
};
