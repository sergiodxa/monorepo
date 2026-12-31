/**
 * An egg, lit from the upper left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** An egg, lit from the upper left. */
export const EGG: Bitmap = drawn(
	[
		"..0000..",
		".011120.",
		"01111220",
		"01122320",
		"01122220",
		"01232220",
		"02222230",
		"02222330",
		".023330.",
		"..0000..",
	],
	PALETTE,
);
