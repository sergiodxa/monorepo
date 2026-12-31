/**
 * The breastplate made from Fafnir, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./fafnir-palette";

/** The breastplate made from Fafnir. */
export const FAFNIR_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#f8c850", "#c08430", "#74421c"],
	front: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"..iI........",
				"..Iaaab.....",
				"..aabbabaaba",
				"...bccbabaar",
				".......baarr",
				".......abaaR",
				".......RRRRa",
				".......cbcbR",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", b: "c", i: "i", R: "R" },
	),
	side: Bitmap.parse(
		[
			"........i...............",
			".......iI...............",
			"........Iaaab...........",
			"........aaabbaba........",
			"........babccbar........",
			"........aba..arR........",
			"........bab..bab........",
			"........RRRRRRaR........",
			"........cbcbcbcR........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"...i........",
				"..iI........",
				"..Iaaab....a",
				"..aabbababaa",
				"...bccbababb",
				".......babaa",
				".......ababb",
				".......RRRRR",
				".......cbcbc",
			],
			{ palettes: PALETTES },
		),
		{ a: "b", b: "c", i: "i", R: "R" },
	),
};
