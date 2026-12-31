/**
 * The icon of the spell named hawk, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COATS } from "./colors";

/** The coats of the branch with the colors of this animal. */
const PALETTES = { default: { ...COATS, b: "#a05c38", c: "#6c3828", y: "#ffc648" } };

/** The icon of the spell named hawk. */
export const HAWK = Bitmap.parse(
	[
		".....ooooo......",
		"...oocccccoo....",
		"..occcbbbbcco...",
		".occbbbbbbbbco..",
		".ocbbbffffbbbo..",
		"ocbbbfkeefbbyoo.",
		"ocbbfffeeffyyyyo",
		"ocbbffffffyyoyyo",
		"occbbfffffoooyyo",
		".occbbffffo..oyo",
		".ojccbbfffo...o.",
		"ojJjccfcffjo....",
		".ojJjjjjjjJjo...",
		"..oojJjyyjJjo...",
		"....oojjjJoo....",
		"......oooo......",
	],
	{ palettes: PALETTES },
);
