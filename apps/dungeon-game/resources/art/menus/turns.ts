/**
 * The arrows at the sides of a character that turns around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** Its colors. */
const PALETTES = {
	default: {
		w: "#ffdf6a",
		o: "#0a0818",
	},
};

/** The arrow at each side, by where it leads. */
export const TURNS = new Sprite({
	frames: {
		last: Bitmap.parse(["...oo", "..owo", ".owwo", "owwwo", ".owwo", "..owo", "...oo"], {
			palettes: PALETTES,
		}),
		next: Bitmap.parse(["oo...", "owo..", "owwo.", "owwwo", "owwo.", "owo..", "oo..."], {
			palettes: PALETTES,
		}),
	},
});
