/**
 * The mark of a sanctuary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** Its circle, seen from above. */
export const SANCTUARY = Bitmap.parse(
	[
		"..ooooo..",
		".occccco.",
		"occtttcco",
		"octowotco",
		"octowotco",
		"occtttcco",
		".occccco.",
		"..ooooo..",
	],
	{ palettes: MAP_COLORS },
);
