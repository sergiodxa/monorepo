/**
 * The face of the armadillo from the front, for the status and the button to ride.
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
		".onno......oNNo.",
		".onnnoooooonNNo.",
		".onnaaaaaabbNNo.",
		"..oaaaaaabbbbo..",
		"..oaddaaaddbbo..",
		"..oaaaaabbbbbo..",
		"..odddddddddco..",
		"..ossssssssSSo..",
		"..oxxssssssxxo..",
		"..oxwssssssxwo..",
		"...osssssssSo...",
		"....ossssSSo....",
		".....osssSo.....",
		".....oxxxxo.....",
		"......oooo......",
	],
	{ palettes: { default: COLORS } },
);
