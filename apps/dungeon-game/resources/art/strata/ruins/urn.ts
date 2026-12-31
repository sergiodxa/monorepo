/**
 * An urn in its niche.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** An urn in its niche. */
export const URN: Bitmap = drawn(
	[
		"...00000...",
		"..0TAABD0..",
		"...0BCD0...",
		"..00BCD00..",
		".0TABBCCD0.",
		"0TAoooooDD0",
		"0TABBBCCDD0",
		"0ABoooooDD0",
		".0ABBCCDD0.",
		"..0ABCDD0..",
		"...0BCD0...",
		"..0TABBD0..",
		"..0000000..",
	],
	PALETTE,
);
