/**
 * The axe one of the companions fights with, held by the end of its handle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The steel of the blade from its edge to its back, a handle of wood, and the outline. */
const PALETTES = {
	default: { n: "#e8f4ff", m: "#98b0c8", M: "#586c88", k: "#b07840", o: "#28222c" },
};

/** The axe, with its blade up and its edge to the left. */
export const AXE_IN_HAND = Bitmap.parse(
	[
		".oooo..",
		"onnmoo.",
		"onnmMko",
		"onnmMko",
		"onnmMko",
		".oomoko",
		"...ooko",
		"....oko",
		"....oko",
		"....oko",
		"....oko",
		"....oo.",
	],
	{ palettes: PALETTES },
);
