/**
 * The cane somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A cane with a curved handle. */
export const CANE = Bitmap.parse(
	[
		".......ooo..",
		"......obbbo.",
		".....oboobbo",
		".....oo.obBo",
		".......obBo.",
		"......obBo..",
		".....obBo...",
		"....obBo....",
		"...obBo.....",
		"..obBo......",
		".osBo.......",
		".ooo........",
	],
	{ palettes: ASKED_COLORS },
);
