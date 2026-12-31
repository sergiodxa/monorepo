/**
 * The flame of a church candle as it leans to the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../../town/palette";

/** The flame of a church candle as it leans to the right. */
export const RIGHT_FLAME: Bitmap = drawn(
	["...x.", "..xx.", ".xuu.", ".ugu.", ".xgx.", "..x.."],
	TOWN_PALETTE,
);
