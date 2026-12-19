// @ts-check
// Isometric grid <-> screen (world px) conversion.
//
//   Grid axes:  +x goes down-right ↘   +y goes down-left ↙
//   [0,0] is the origin; [1,0] is one tile down-right, [0,1] one tile down-left,
//   [1,1] is straight down, [1,-1] is straight right.
import { TILE } from "./tokens.js";

/** @param {number} gx @param {number} gy */
export const toScreen = (gx, gy) => ({ x: (gx - gy) * TILE.w, y: (gx + gy) * TILE.h });

/** @param {number} x @param {number} y */
export const toGrid = (x, y) => ({ gx: (x / TILE.w + y / TILE.h) / 2, gy: (y / TILE.h - x / TILE.w) / 2 });

/** @param {[number, number]} at */
export const atScreen = (at) => toScreen(at[0], at[1]);
