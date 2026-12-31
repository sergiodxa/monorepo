/**
 * The flame of a church candle as it burns straight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../../town/palette";

/** The flame of a church candle as it burns straight. */
export const STRAIGHT_FLAME: Bitmap = drawn(
	["..x..", "..u..", ".xux.", ".ugu.", ".xgx.", "..x.."],
	TOWN_PALETTE,
);
