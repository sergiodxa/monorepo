/**
 * What the set of Kagutsuchi puts on the body, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { PALETTES } from "../god-palettes/kagutsuchi";
import { mirrored } from "../mirrored";

/** What the set of Kagutsuchi puts on the body. */
export const KAGUTSUCHI_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#6c5c64", "#483840", "#2c2028"],
	gems: { y: "k" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...kkk......",
				"..kkekK.....",
				"..kekKKkkkKk",
				"...eKKkekkee",
				".......kkeey",
				".......kekey",
				".......KKKKe",
				".......kekek",
			],
			{ palettes: PALETTES },
		),
		{ k: "K", e: "E" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"..........kkk...........",
			".........kkekK..........",
			"........kkekKkke........",
			"........kekKKkey........",
			"........kke..eke........",
			"........kkk..key........",
			"........KKKKKKKe........",
			"........kekkekke........",
		],
		{ palettes: PALETTES },
	),
};
