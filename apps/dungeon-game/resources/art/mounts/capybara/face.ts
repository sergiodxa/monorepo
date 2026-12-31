/**
 * The face of the capybara from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		"..oo........oo..",
		".oeo........oeo.",
		".ocooooooooooco.",
		"..oaaaaaabbbbo..",
		"..oaaaabbbbbbo..",
		"..oaaabbbbbbbo..",
		".oxxabbbbbbbxxo.",
		".oxwbbbbbbbbwxo.",
		".oabbbbbbbbbbbo.",
		".oabbbbbbbbbbbo.",
		".obbbnnnnnnbbbo.",
		".obbnonnnnonbbo.",
		".obbbnnnnnnbbbo.",
		".ocbbbbnnbbbbco.",
		"..occcccccccco..",
		"...oooooooooo...",
	],
	{ palettes: { default: COLORS } },
);
