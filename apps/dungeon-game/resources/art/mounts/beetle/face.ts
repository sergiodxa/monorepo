/**
 * The face of the beetle from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		".oo..........oo.",
		"oggo........oggo",
		"ogGho......ohGgo",
		".ooohoooooohooo.",
		"....ohabbbbho...",
		"...oaaabbbbbbo..",
		"..oaaabbbbbbbco.",
		"..odddddddddddo.",
		".ohhhhhhhhhhhHo.",
		".ohvvhhhhhhvvHo.",
		".ohvxhhhhhhxvHo.",
		".ohvxhhhhhhxvHo.",
		".ohhhhhhhhhhhHo.",
		"..ohhghhhhghHo..",
		"...ohhggggHHo...",
		"....oooooooo....",
	],
	{ palettes: { default: COLORS } },
);
