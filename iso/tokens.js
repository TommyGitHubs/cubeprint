// @ts-check
// Design tokens shared by the editor, components and tools.
// Change a value here and every block, wire and pill follows.

export const INK = "#232323";

/** Half tile size in px. A tile is a 2:1 diamond: TILE.w wide each side, TILE.h tall each side. */
export const TILE = { w: 40, h: 20 };

/** Block colors: [top face, side face, dark side face]. Use the key in diagrams ("color": "blue"). */
export const COLORS = {
  blue: ["#cfdcf8", "#9fb6ea", "#7f98d6"],
  orange: ["#fbd2b0", "#f3a978", "#de8d5a"],
  green: ["#d3ecc0", "#a9d68b", "#86bd67"],
  purple: ["#e2dafa", "#c3b4ef", "#a493dd"],
  yellow: ["#fbe6a6", "#f3cd5e", "#dcb240"],
  red: ["#f8cfca", "#ec9a90", "#d9776c"],
  sand: ["#f6f1e7", "#e4dccd", "#cfc5b3"],
  ink: ["#5d5a55", "#3d3b38", "#2b2a28"],
};

/** Pill (label) background tones. */
export const TONES = {
  plain: "#fffdf8",
  green: "#d3ecc0",
  orange: "#fbd2b0",
  purple: "#e2dafa",
  yellow: "#fbe6a6",
  red: "#f8cfca",
  blue: "#cfdcf8",
};

/** Packet flow types animated along links ("flow": "message"). */
export const FLOWS = {
  message: { color: "#f7d77c", label: "message" },
  "store-write": { color: "#5b5b5b", label: "store write" },
  lookup: { color: "#f6b98a", label: "lookup" },
  push: { color: "#c3b4ef", label: "push notification" },
  heartbeat: { color: "#b9dea0", label: "heartbeat" },
  failed: { color: "#e8786e", label: "failed request" },
};

/** Wire colors ("color" of a link). Same keys as COLORS, but darker so thin lines read on the paper background. */
export const WIRES = {
  blue: "#3f66c9",
  orange: "#d9692b",
  green: "#4f9233",
  purple: "#7a5fd0",
  yellow: "#c4930f",
  red: "#cf4437",
  sand: "#a08a68",
  ink: INK,
};
/** Dashed wires without a color. */
export const WIRE_DASHED = "#8f877b";

/** Link styles and arrow modes allowed in diagrams. */
export const LINK_STYLES = ["solid", "dashed"];
export const ARROWS = ["both", "end", "none"];
