// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "jar-file",
  name: "JAR File",
  category: "Compute",
  description: "Java archive started by another service (java -jar app.jar).",
  defaults: { label: "app.jar", color: "orange" },
  props: {
    command: { type: "string", default: "java -jar" },
    args: { type: "string", default: "" },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: String(node.props?.command ?? "java -jar"), icon: "jar" });
  },
};
