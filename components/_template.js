// @ts-check
// TEMPLATE — copy this file to components/<type>.js to make a new component.
//   1. File name = `type` (lowercase, dashes). Files starting with "_" are ignored.
//   2. Pick ONE block primitive from iso/primitives.js:
//        hexBlock  → services, gateways, caches (label + icon on top)
//        slabBlock → AWS services, queues, streams, buckets (label on the side face)
//        cylinder  → databases (put the label in a pill beside it)
//        pedestal + phone/monitor → clients (label in a pill below)
//   3. Icons come from iso/icons.js (add one there if you need it).
//   4. Run `npm run validate`. The editor picks the file up automatically.
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "my-component", // ← must equal the file name
  name: "My Component",
  category: "Compute",
  description: "One line about what this block represents.",
  defaults: { label: "My Component", color: "blue" },
  props: {
    replicas: { type: "number", default: 1 },
  },
  radius: 54, // size of the hover frame (wires stop at the drawn outline by themselves)
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "server" });
  },
};
