/**
 * The mark of something on its way into its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** An arrow down, over what the character has at hand and is still to be put away. */
export const COMING = Bitmap.parse(["oooooo", "owwwwo", "ooggoo", "oggggo", "ooggoo", ".oooo."], {
	palettes: {
		default: {
			o: "#0a0818",
			w: "#ffffff",
			g: "#b0f080",
		},
	},
});
