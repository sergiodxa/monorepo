/**
 * The face of the skunk from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		"................",
		".ooo...oo...ooo.",
		"obbbo.owwo.obbbo",
		"obaabowwwwobbbbo",
		".obaaawwwwbbbbo.",
		".oaaaawwwwbbbbo.",
		"oaaaaawwwwbbbbbo",
		"oaaexaawwbbxebbo",
		"oaaxxabwwbbxxbbo",
		"oabbbbbwwbbbbbco",
		".obbbbbnnbbbbco.",
		".obbbbnnnnbbbco.",
		"..obbbbnnbbbco..",
		"...obbbccbbco...",
		"....oobccboo....",
		"......oooo......",
	],
	{ palettes: { default: COLORS } },
);
