/**
 * The mark at the end of the row of a book.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The mark of a spell the character knows. */
export const KNOWN = Bitmap.parse(["......g", ".....gg", ".g..gg.", ".gggg..", "..gg..."], {
	palettes: {
		default: {
			g: "#b0f080",
		},
	},
});
