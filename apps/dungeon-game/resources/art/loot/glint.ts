/**
 * The glint over an item on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** Its colors. */
const PALETTES = {
	default: {
		w: "#ffffff",
		x: "#a8e8ff",
	},
};

/** A glint that grows and goes out, with two pixels for each unit. */
export const GLINT = new Sprite({
	frames: {
		small: Bitmap.parse(
			[".......", ".......", "...w...", "..www..", "...w...", ".......", "......."],
			{ palettes: PALETTES },
		),
		large: Bitmap.parse(
			["...x...", "...w...", "..xwx..", "xwwwwwx", "..xwx..", "...w...", "...x..."],
			{ palettes: PALETTES },
		),
		fading: Bitmap.parse(
			["x.....x", ".x...x.", "...w...", "..w.w..", "...w...", ".x...x.", "x.....x"],
			{ palettes: PALETTES },
		),
	},
});
