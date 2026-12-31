/**
 * The flame of the candle at its lowest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CANDLE_COLORS } from "./colors";

/** The flame of the candle at its lowest. */
export const LOW_FLAME: Bitmap = drawn(
	["..........", "....Rr....", "...rfr....", "...rwf....", "...rwr....", "....f....."],
	CANDLE_COLORS,
);
