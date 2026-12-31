/**
 * The mantle of Arachne over the shoulders, from every side. The character is put together from rows, so its keys
 * are those of the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { TROPHY_TONES } from "./colors";

/** The colors of the mantle: its threads over its cloth. The edge takes its own from whoever wears it. */
const PALETTES = {
	default: { edge: "#28222c", thread: TROPHY_TONES.mantle[0], cloth: TROPHY_TONES.mantle[2] },
};

/** The key of each color in the rows of the character. */
export const KEYS = { o: "edge", u: "thread", V: "cloth" } as const;

/** Threads that cross, and an edge that hangs to the belt, with a frame for each side. */
export const MANTLE = new Sprite({
	frames: {
		down: Bitmap.parse(
			[
				".oo..........oo.",
				"ouVuoouVuVoouVuo",
				"oVuVoVuVuVuoVuVo",
				"oouVouVuuVuoVuoo",
				"....oVoooouo....",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
		side: Bitmap.parse(
			[
				"................",
				"....ouVuVuo.....",
				"...ouVuVuVuo....",
				"...oVuVuVuVo....",
				"....ooVuooo.....",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
		up: Bitmap.parse(
			[
				".oo..........oo.",
				"ouVuouVuVuVouVuo",
				"oVuVuVuVuVuVuVuo",
				"oouVuVuVuVuVuVoo",
				"....oVuVuVuo....",
			],
			{ palettes: PALETTES, keys: KEYS },
		),
	},
});
