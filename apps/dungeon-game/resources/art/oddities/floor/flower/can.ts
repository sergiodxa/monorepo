/**
 * The small can somebody waters the flower with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The small can somebody waters the flower with. */
export const CAN: Bitmap = drawn(
	[
		"...bbbb.....",
		"..b....b....",
		".bSbbbbb..bb",
		".bSbbbbB.bb.",
		".bSbbbbBbb..",
		".bbbbbbBb...",
		".bbbbbBB....",
		".BBBBBBB....",
	],
	FLOOR_COLORS,
);
