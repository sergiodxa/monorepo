/**
 * A crystal in the rock of the title screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A crystal that shows in the wall of the dungeon. */
export const VEIN = Bitmap.parse(["..o..", ".owo.", "owxyo", "oxxyo", "oxyyo", ".oyo.", "..o.."], {
	palettes: {
		default: {
			o: "#14183c",
			w: "#effeff",
			x: "#7de8ff",
			y: "#3c84e0",
		},
	},
});
