/**
 * The shield of Arthur in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The shield of Arthur: three crowns of gold over blue. */
export const ARTHUR = Bitmap.parse(
	[
		"oooooooooo",
		"obbbbbbbbo",
		"obyByyByBo",
		"obyyYyyYBo",
		"oblllllllo",
		"oblyByBLBo",
		"obLyyYLLBo",
		".obLLLLBo.",
		"..obLLBo..",
		"...oooo...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.arthur } } },
);
