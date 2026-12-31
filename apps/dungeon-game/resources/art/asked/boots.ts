/**
 * The boots somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A pair of boots. */
export const BOOTS = Bitmap.parse(
	[
		"oooo...oooo.",
		"obBo...obBo.",
		"obBo...obBo.",
		"obBo...obBo.",
		"obBoo..obBoo",
		"obbbBo.obbBo",
		"oBBBBo.oBBBo",
		"oooooo.ooooo",
	],
	{ palettes: ASKED_COLORS },
);
