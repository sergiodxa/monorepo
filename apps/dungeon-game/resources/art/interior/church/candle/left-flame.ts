/**
 * The flame of a church candle as it leans to the left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../../town/palette";

/** The flame of a church candle as it leans to the left. */
export const LEFT_FLAME: Bitmap = drawn(
	[".x...", ".xx..", ".uux.", ".ugu.", ".xgx.", "..x.."],
	TOWN_PALETTE,
);
