/**
 * The book somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A blue book with a plate on its cover. */
export const BOOK = Bitmap.parse(
	[
		".ooooooooo.",
		"ouuuuuuuuUo",
		"ouwwwwwwuUo",
		"ouwSSSSwuUo",
		"ouwwwwwwuUo",
		"ouuuuuuuuUo",
		"ouuuuuuuuUo",
		"oUWWWWWWWWo",
		"oUUUUUUUUUo",
		".ooooooooo.",
	],
	{ palettes: ASKED_COLORS },
);
