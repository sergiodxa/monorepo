/**
 * The face of the lizard from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		".......oo.......",
		"......oeeo......",
		".....oeeeeo.....",
		"...oooeEEeooo...",
		"..oaaaaaaabbbo..",
		".oaaaaaaabbbbbo.",
		".oyyaaaaabbbyyo.",
		".oxyaaaabbbbyxo.",
		".oyyaaaabbbbyyo.",
		".obaaaabbbbbbco.",
		"..obaabbbbbbco..",
		"..obbdbbbbdbco..",
		"...obbbbbbbco...",
		"...oyyyyyyyyo...",
		"....oyyyyyyo....",
		".....oooooo.....",
	],
	{ palettes: { default: COLORS } },
);
