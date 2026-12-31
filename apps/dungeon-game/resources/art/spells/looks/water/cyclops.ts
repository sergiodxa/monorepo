/**
 * The icon of the spell named cyclops, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { WATER } from "../../effect";

/** The colors of the cyclops, by the light of the sea he comes out of. */
const PALETTES = {
	default: {
		...WATER,
		a: "#b8d8b0",
		b: "#78a890",
		c: "#486c70",
		y: "#ffd860",
		k: "#201430",
		r: "#a8a0a0",
		R: "#605c68",
	},
};

/** The icon of the spell named cyclops. */
export const CYCLOPS = Bitmap.parse(
	[
		"......oooo......",
		".....oyyyyo.....",
		"...oooaaaaooo...",
		"..oaaaaaaaabbo..",
		".oaaaooooooabbo.",
		".oaaowwwwwwobbo.",
		"oaaowwwjjwwwobbo",
		"oaaowwjkkjwwobco",
		"oabowwjkkjwwobco",
		"oabbowwjjwwobbco",
		".obbboooooobbco.",
		".obbbbbccbbbcco.",
		"..obbwooooowco..",
		"..oobbbbbbccoo..",
		"....ooccccoo....",
		"......oooo......",
	],
	{ palettes: PALETTES },
);
