/**
 * The materials of the bell and its tower.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material } from "../sculpture";

/** What the bell and its tower are made of. */
export const MATERIALS = {
	bronze: ["#1b2a2a", "#2c4a42", "#4a6a4e", "#8a8448", "#c4a852", "#f2de92"],
	iron: ["#1d1a26", "#33303f", "#4d4a5c", "#6b697c", "#9291a2", "#c4c4cf"],
	wood: ["#24160f", "#3f281a", "#5d3e26", "#7d5734", "#a07746", "#c39c62"],
	stone: ["#2b2d3a", "#474b58", "#686d76", "#8d9292", "#b3b5aa", "#d8d8c6"],
	dark: ["#07060c", "#0b0912", "#100d18", "#15121f", "#1b1727", "#221d30"],
} as const satisfies Record<string, Material>;
