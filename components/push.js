// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "push",
  name: "Push",
  category: "Clients",
  description: "Push notification service (APNs / FCM).",
  defaults: { label: "Push\nAPNs/FCM", color: "yellow" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "bell" });
  },
};
