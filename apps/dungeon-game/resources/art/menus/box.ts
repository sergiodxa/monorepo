/**
 * The box beside each thing a mission needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** Its colors. */
const PALETTES = {
	default: {
		o: "#6670a8",
		g: "#b0f080",
	},
};

/** The box still empty, and with its mark. */
export const BOX = new Sprite({
	frames: {
		empty: Bitmap.parse(
			["ooooooo", "o.....o", "o.....o", "o.....o", "o.....o", "o.....o", "ooooooo"],
			{ palettes: PALETTES },
		),
		marked: Bitmap.parse(
			["oooooog", "o....gg", "o...gg.", "gg.gg.o", "oggg..o", "o.g...o", "ooooooo"],
			{ palettes: PALETTES },
		),
	},
});
