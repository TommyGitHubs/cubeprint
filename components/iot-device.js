// @ts-check
import { boxBlock } from "../iso/primitives.js";

/** @type {import("../iso/schema.js").ComponentDef} */
export default {
  type: "iot-device",
  name: "IoT Device",
  category: "Clients",
  description: "Sensor / embedded device sending telemetry.",
  defaults: { label: "IoT", color: "sand" },
  props: { protocol: { type: "string", default: "MQTT" } },
  radius: 50,
  render(g, node) {
    boxBlock(g, { color: node.color, label: node.label, icon: "chip", a: 50, d: 22 });
  },
};
