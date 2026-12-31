/**
 * The food of the foes that eat meat.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PASTIME_COLORS } from "./colors";

/** A roast on its bone, for whoever eats meat. */
export const ROAST = Bitmap.parse(
	[
		"......oooooo....",
		"....oohhhmmmoo..",
		"...ohhhmmmmmmMo.",
		"oo.ohhmmmmmmmMo.",
		"obooohmmmmmmMMo.",
		"obbbbommmmmMMo..",
		"oboooooMMMMoo...",
		"oo.....oooo.....",
	],
	{ palettes: PASTIME_COLORS },
);
