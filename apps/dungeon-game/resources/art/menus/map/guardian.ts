/**
 * The mark of the guardian of a floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { MAP_COLORS } from "./colors";

/** The head of a monster with its crown of horns. */
export const GUARDIAN = Bitmap.parse(
	[
		"o.o.o.o..",
		"ovovovoo.",
		"ovvvvvvo.",
		"opvvvpvuo",
		"ooovooouo",
		"ovvvvvuuo",
		"ouvouvuo.",
		".oo.ooo..",
	],
	{ palettes: MAP_COLORS },
);
