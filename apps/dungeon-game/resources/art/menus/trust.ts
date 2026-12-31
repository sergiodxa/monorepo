/**
 * The mark of each step of the trust somebody has in the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A step still to come, and in the palette `reached` one that is. */
export const TRUST_STEP = Bitmap.parse(["..o..", ".oto.", "ottto", ".oto.", "..o.."], {
	palettes: {
		default: {
			o: "#3a4488",
			t: "#141844",
		},
		reached: {
			o: "#c08838",
			t: "#ffdf6a",
		},
	},
});
