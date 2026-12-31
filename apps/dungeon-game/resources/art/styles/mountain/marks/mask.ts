/**
 * The mask with horns in the shrine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The mask with horns in the shrine. */
export const MASK: Bitmap = drawn(
	[
		"0w0......0w0",
		"0ww0....0ww0",
		".0ww0000ww0.",
		".0RRRRRRRR0.",
		"0RR0RRRR0RQ0",
		"0RT00RR00TQ0",
		"0RRRRRRRRQQ0",
		"0PR000000PQ0",
		".0Pw0000wQ0.",
		".0PP0PP0QQ0.",
		"..00000000..",
	],
	PALETTE,
);
