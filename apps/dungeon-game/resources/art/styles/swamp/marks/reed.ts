/**
 * A reed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A reed. */
export const REED: Bitmap = drawn(
	["..H..", "..H..", ".LH..", ".L..L", "..L.L", "..LL.", "..M.."],
	PALETTE,
);
