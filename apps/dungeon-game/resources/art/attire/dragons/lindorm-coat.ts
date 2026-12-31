/**
 * The breastplate made from Lindorm, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./lindorm-palette";

/** The breastplate made from Lindorm. */
export const LINDORM_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#f0ecfc", "#b4b0d4", "#706c9c"],
	front: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"..ij.i......",
				"..jJjjJa....",
				"..aabaabaaab",
				"...babbaabaa",
				"....b..babab",
				".......jJbaa",
				".......bjJba",
				".......cbbjJ",
			],
			{ palettes: PALETTES },
		),
		{ i: "j", j: "J", J: "K", a: "a", b: "b" },
	),
	side: Bitmap.parse(
		[
			"........i...............",
			".......ij.i.............",
			"........jJjJa...........",
			"........aabaaba.........",
			"........babbaaba........",
			"........bab.aba.........",
			"........jJa..aba........",
			"........bjJabbab........",
			"........cbbjJbcb........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"..ij.i.....i",
				"..jJjjJa..ij",
				"..aabaabaajJ",
				"...babbaabaa",
				"....b..babbi",
				".......jJbij",
				".......bjJjJ",
				".......cbbjJ",
			],
			{ palettes: PALETTES },
		),
		{ i: "j", j: "J", J: "K", a: "b", b: "b" },
	),
};
