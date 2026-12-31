/**
 * The icon of the spell named white stag, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COATS } from "./colors";

/** The coats of the branch with the colors of this animal. */
const PALETTES = { default: { ...COATS, w: "#f8fcf4", i: "#c4d8d8", f: "#f0c8c8", y: "#ffd860" } };

/** The icon of the spell named white stag. */
export const WHITE_STAG = Bitmap.parse(
	[
		".oo.o......o.oo.",
		".oyoyo....oyoyo.",
		"..oyyo....oyyo..",
		"..ooyyo..oyyoo..",
		"....oyyooyyo....",
		".ooooowwwwooooo.",
		".offowwwwwwoffo.",
		"..oowwwwwwwwoo..",
		"...owekwwkewo...",
		"...oiwwwwwwio...",
		"....oiwwwwio....",
		".oo.oiwkkwio.oo.",
		"ojjoojwkkwjoojjo",
		".ojJjjjjjjjjJjo.",
		"..oojJjyyjJjoo..",
		"....oooooooo....",
	],
	{ palettes: PALETTES },
);
