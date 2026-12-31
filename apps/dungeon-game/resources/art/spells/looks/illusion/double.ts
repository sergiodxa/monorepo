/**
 * The icon of the spell named double, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ILLUSION_ICONS } from "./colors";

/** The icon of the spell named double. */
export const DOUBLE = Bitmap.parse(
	[
		".oooooo..oooooo.",
		"oppppppoocccccco",
		"opwppppooccccwco",
		"opoopooooccoocoo",
		"opoopooooccoocoo",
		"oppppppoocccccco",
		"opPppPpooccccCco",
		"opPooPpooccccCco",
		".oPPPPo..oCooCo.",
		".ooPPoo..ooCCoo.",
		"...oo......oo...",
		"...oPo....oCo...",
		"....oPo..oCo....",
		".....oPooCo.....",
		"......oPCo......",
		".......oo.......",
	],
	{ palettes: ILLUSION_ICONS },
);
