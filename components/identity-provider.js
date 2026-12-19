// @ts-check
import { hexBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "identity-provider",
  name: "Identity Provider",
  category: "Security",
  description: "SSO / OIDC / SAML identity provider.",
  defaults: { label: "IdP", color: "blue" },
  props: { protocol: { type: "string", default: "OIDC" } },
  radius: 54,
  render(g, node) {
    hexBlock(g, { color: node.color, label: node.label, icon: "idcard" });
  },
};
