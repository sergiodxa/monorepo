/**
 * The note an adventurer leaves for whoever comes after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { TRACE_COLORS } from "./colors";

/** A written page held down by a stone. */
export const NOTE = Bitmap.parse(
	[
		"..oooooooooo..",
		".owwwwwwwwwWo.",
		".owiiiwiiwwWo.",
		".owwwwwwwwwWo.",
		".owiiwiiiiwWo.",
		".owwwwoooowWo.",
		".owiiossssoWo.",
		".owwossssSSoo.",
		".owwosSSSSSo..",
		".oWWWoooooo...",
		"..oooo........",
	],
	{ palettes: TRACE_COLORS },
);
