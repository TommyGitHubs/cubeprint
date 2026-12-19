// @ts-check
import { slabBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "aws-s3",
  name: "S3",
  category: "AWS",
  description: "Amazon S3 object storage bucket.",
  defaults: { label: "S3", color: "green" },
  props: {
    versioning: { type: "boolean", default: false },
  },
  radius: 56,
  render(g, node) {
    slabBlock(g, { color: node.color, label: node.label, sub: "bucket", icon: "bucket" });
  },
};
