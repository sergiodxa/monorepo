/**
 * The face of the boar from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		".oo....ee....oo.",
		"oaao..oeeo..obbo",
		"oaaaoooeeooobbbo",
		".oaaaaaaaaaabbo.",
		"..oaaaaaaaabbo..",
		".oaaaaaaaaaabbo.",
		".oaxxaaaaabxxbo.",
		".oaxvaaaaabvxbo.",
		".oaaaaaaaabbbbo.",
		".oaaaonnnNobbbo.",
		".owaonnnnNNobwo.",
		".owaonxnnxNobwo.",
		".owwonxnnxNowwo.",
		"..oWaonnnNobWo..",
		"...oobonnobboo..",
		".....oooooo.....",
	],
	{ palettes: { default: COLORS } },
);
