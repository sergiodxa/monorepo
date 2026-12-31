/**
 * The bundle an adventurer leaves to pick up on the way back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { TRACE_COLORS } from "./colors";

/** A cloth tied with a rope around what it holds. */
export const BUNDLE = Bitmap.parse(
	[
		"......oo.oo.....",
		".....okcockc....",
		".....oCcoCco....",
		"......oyyyo.....",
		".....ookccoo....",
		"...ookkccccCoo..",
		"..okkccccccccCo.",
		".okkcccyycccccCo",
		".okccccyyccccCCo",
		".occcccYYccccCCo",
		".occccccccccCCCo",
		".oCcccccccCCCCCo",
		"..oCCCCCCCCCCCo.",
		"...ooooooooooo..",
	],
	{ palettes: TRACE_COLORS },
);
