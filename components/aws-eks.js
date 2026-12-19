// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-eks",
  name: "EKS",
  category: "AWS",
  description: "Amazon EKS managed Kubernetes cluster.",
  defaults: { label: "EKS", color: "orange" },
  props: {
    nodes: { type: "number", default: 6 },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "kubernetes", icon: "k8s" });
  },
};
