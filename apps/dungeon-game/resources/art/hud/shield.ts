/**
 * What the status shows where a shield is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The shape of a shield, in the colors of something that is not there. */
export const LOST_SHIELD = Bitmap.parse(
	[
		".oooooooooooo.",
		".owwwwwwwwwAo.",
		".owaaaaaaaaAo.",
		".owaaAAAAaaAo.",
		".owaaAaaAaaAo.",
		".owaaAaaAaaAo.",
		".owaaAAAAaaAo.",
		"..owaaaaaaAo..",
		"..owaaaaaaAo..",
		"...owaaaaAo...",
		"....ooAAoo....",
		"......oo......",
	],
	{ palettes: { default: { o: "#1a1624", w: "#5c4a5c", a: "#584858", A: "#443648" } } },
);
