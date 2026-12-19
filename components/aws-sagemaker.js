// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-sagemaker",
  name: "SageMaker",
  category: "AWS",
  description: "Amazon SageMaker model training and endpoints.",
  defaults: { label: "SageMaker", color: "green" },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "ml", icon: "nn" });
  },
};
