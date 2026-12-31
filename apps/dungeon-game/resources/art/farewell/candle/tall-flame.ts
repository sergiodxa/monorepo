/**
 * The flame of the candle at its tallest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CANDLE_COLORS } from "./colors";

/** The flame of the candle at its tallest. */
export const TALL_FLAME: Bitmap = drawn(
	["....R.....", "....r.....", "...rfr....", "...rwr....", "...rwf....", "....f....."],
	CANDLE_COLORS,
);
