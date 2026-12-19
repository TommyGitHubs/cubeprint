// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "service-mesh",
  name: "Service Mesh",
  category: "Network",
  description: "Sidecar mesh for service-to-service traffic (mTLS, retries).",
  defaults: { label: "Mesh", color: "purple" },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "mesh" });
  },
};
