/**
 * The heads of light that come out of whoever wears the set of Tiamat.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

/** Its outline, light, body, shadow, eye, horns and teeth. Each head wears the light of its element over them. */
const COLORS = {
	default: {
		o: "#14101c",
		l: "#f0f0f0",
		b: "#c0c0c0",
		s: "#808080",
		e: "#ffffff",
		h: "#fff4d8",
		w: "#ffffff",
	},
};

/** A head that looks to the right, with its jaws closed and open. */
export const LIGHT_HEAD = new Sprite({
	frames: {
		calm: Bitmap.parse(
			[
				".oo...............",
				"ohho..............",
				".ohhoo............",
				"..ohhoooo.........",
				".ooolllllooo......",
				"ohholbbelbllooooo.",
				".oolbbbbbbbbllllbo",
				"..obbbbbbbbbbbbbso",
				"..osbbbwsssssssso.",
				"..osssooooooooooo.",
				"...ooo............",
			],
			{ palettes: COLORS },
		),
		open: Bitmap.parse(
			[
				".oo...............",
				"ohho.......oooo...",
				".ohhoo..oooolllo..",
				"..ohhoooollllbbbo.",
				".ooolllllbbbbsso..",
				"ohholbbelbbwowo...",
				".oolbbbbbooo......",
				"..obbbbbsoowowo...",
				"..osbbbbbbbbbbso..",
				"..ossssssssssso...",
				"...ooooooooooo....",
			],
			{ palettes: COLORS },
		),
	},
});
