/**
 * The sign over the icon of a piece about to break.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A red mark of exclamation on a dark plate. */
export const CRACK = Bitmap.parse(["ooooo", "orrro", "orrro", "orrro", "ooooo", "orrro", "ooooo"], {
	palettes: {
		default: {
			o: "#0a0818",
			r: "#ff7060",
		},
	},
});
