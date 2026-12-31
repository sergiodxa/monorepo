/**
 * The chakram, which a hand takes by its lower part. It is drawn as a hand holds it, point up, once for every
 * metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LEATHER_PALETTES } from "./palettes";

/** A chakram seen flat: a sharp ring, wrapped in leather where the hand takes it. */
export const CHAKRAM = Bitmap.parse(
	[
		"...ooooo...",
		".oobbbbboo.",
		".obbbaaaao.",
		"obbaoooaaAo",
		"obbo...oaAo",
		"obao...oaAo",
		"obao...oAAo",
		"obaaoooAAAo",
		".oaakkkAAo.",
		".ooAkKkAoo.",
		"...ooooo...",
	],
	{ palettes: LEATHER_PALETTES },
);
