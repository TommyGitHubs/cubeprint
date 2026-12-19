// @ts-check
import { pedestal, browserWindow, pill } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "browser",
  name: "Browser",
  category: "Clients",
  description: "Web app running in a browser. Label in a pill below.",
  defaults: { label: "Web App", color: "sand" },
  radius: 62,
  lift: 30,
  render(g, node) {
    const top = pedestal(g, { color: node.color });
    browserWindow(g, 0, top + 2);
    if (node.label) pill(g, 0, 62, node.label, { icon: "◰" });
  },
};
