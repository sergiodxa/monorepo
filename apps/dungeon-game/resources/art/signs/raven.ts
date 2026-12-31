/**
 * The ravens that fly over whoever wears the set of Odin.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** The black of a raven, the blue of its feathers, its eye and its beak. */
const COLORS = { default: { x: "#1c2148", f: "#6c82c4", e: "#ffe070", o: "#a8a8b8" } };

/** A raven with its wings up and with them down, looking to the right. */
export const RAVEN = new Sprite({
	frames: {
		up: Bitmap.parse(
			[
				"x.......x.",
				"xx.....xx.",
				".xx...xx..",
				"..xffxx...",
				"..xxxxxex.",
				".xxxxxxoo.",
				"xx.xxx....",
			],
			{ palettes: COLORS },
		),
		down: Bitmap.parse(
			[
				"..........",
				"..........",
				"..xxxx....",
				".xffxxxex.",
				"xxxxxxxxoo",
				"xx.xxx....",
				"x...x.....",
			],
			{ palettes: COLORS },
		),
	},
});
