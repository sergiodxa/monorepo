/**
 * The helmet of a miner on a shelf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The helmet of a miner on a shelf. */
export const HELMET: Bitmap = drawn(
	["....0000....", "..00TTyy00..", ".0TTTTyyyy0.", ".0T11yyyyV0.", "0TT11yyyyVV0", "000000000000"],
	PALETTE,
);
