/**
 * What a bow shoots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** An arrow flying to the right. */
export const ARROW = Bitmap.parse(["rr.......b..", "wrkkkkkkkbbb", "rr.......b.."], {
	palettes: {
		default: {
			r: "#d05848",
			w: "#f0e8d8",
			k: "#b88850",
			b: "#e8f0f8",
		},
	},
});
