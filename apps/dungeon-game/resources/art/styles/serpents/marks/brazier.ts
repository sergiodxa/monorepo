/**
 * A brazier on the wall, lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A brazier on the wall, lit. */
export const BRAZIER: Bitmap = drawn(
	[
		"....2....",
		"...212...",
		"..32123..",
		".3221223.",
		".3211123.",
		"000000000",
		"0TTTTUUV0",
		".0TTUUV0.",
		"..0TUV0..",
		"...000...",
	],
	PALETTE,
);
