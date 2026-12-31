/**
 * The axe one of the companions fights with, held by the end of its handle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A handle of wood, and the outline. */
const PALETTES = { default: { k: "#b07840", o: "#28222c" } };

/** The axe, with its blade up. The blade is only its outline, and shows whatever is behind it. */
export const AXE_IN_HAND = Bitmap.parse(
	[
		".oooo..",
		"o...oo.",
		"o....ko",
		"o....ko",
		"o....ko",
		".oo.oko",
		"...ooko",
		"....oko",
		"....oko",
		"....oko",
		"....oko",
		"....oo.",
	],
	{ palettes: PALETTES },
);
