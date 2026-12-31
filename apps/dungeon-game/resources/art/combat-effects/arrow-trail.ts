/**
 * The air an arrow cuts, in two frames that take turns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** How the air is written, and its colors. */
const AIR = {
	palettes: { default: { near: "#d6f0ffb0", far: "#d6f0ff50" } },
	keys: { w: "near", x: "far" },
} as const;

/** The air an arrow cuts, to draw behind one that flies to the right. */
export const ARROW_TRAIL = new Sprite({
	frames: {
		long: Bitmap.parse(
			[
				"....xxxxwwwwwwww",
				"................",
				"xxxx..xxxxwwwwww",
				"................",
				"......xxxxwwwwww",
			],
			AIR,
		),
		broken: Bitmap.parse(
			[
				"......xxxxwwwwww",
				"................",
				"..xxxxxx..wwwwww",
				"................",
				"...xxxx.wwwwwwww",
			],
			AIR,
		),
	},
});
