/**
 * The flame of the candle with its tip bent to the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CANDLE_COLORS } from "./colors";

/** The flame of the candle with its tip bent to the right. */
export const BENT_FLAME: Bitmap = drawn(
	[".....R....", "....r.....", "....fr....", "...rwf....", "...rwr....", "....f....."],
	CANDLE_COLORS,
);
