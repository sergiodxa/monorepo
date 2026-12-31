/**
 * The face of the otter from the front, for the status and the button to ride.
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
		"................",
		"..ooooooooooo...",
		".obooaaaaabooco.",
		".oboaaaaaabbbco.",
		"..oaaaaaabbbbo..",
		".oaaaaaaabbbbbo.",
		".oavxaaaabbxvbo.",
		".oaxxaaaabbxxbo.",
		".oaaawnnnnwbbbo.",
		".oawwwnnnnwwWbo.",
		"nnowwwwnnwwwWonn",
		"..owwwwwwwwWWo..",
		"nn.owwwwwwwWo.nn",
		"....oowwwWoo....",
		"......oooo......",
	],
	{ palettes: { default: COLORS } },
);
