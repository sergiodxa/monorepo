/**
 * The flame of the candle as it leans to the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CANDLE_COLORS } from "./colors";

/** The flame of the candle as it leans to the right. */
export const RIGHT_FLAME: Bitmap = drawn(
	["..........", "....r.....", "....fr....", "...rwr....", "...fwr....", "....f....."],
	CANDLE_COLORS,
);
