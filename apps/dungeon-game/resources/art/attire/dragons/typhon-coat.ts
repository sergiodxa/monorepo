/**
 * The breastplate made from Typhon, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./typhon-palette";

/** The breastplate made from Typhon. */
export const TYPHON_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#c04840", "#8c2834", "#541828"],
	front: mirrored(
		Bitmap.parse(
			[
				"...l........",
				"..lk.l......",
				"..lkklk.....",
				"..kkkkkabban",
				"...KKKbabbnm",
				".......babnm",
				".......bbban",
				".......kkkkK",
				".......bcbcn",
			],
			{ palettes: PALETTES },
		),
		{ l: "k", k: "K", a: "b", b: "c" },
	),
	side: Bitmap.parse(
		[
			"........l...............",
			".......lk..l............",
			"........kklkk...........",
			"........kkkkkkbn........",
			"........bKKKKbnm........",
			"........bab..bnm........",
			"........cba..abn........",
			"........KKkkkkkK........",
			"........ccbcbbcb........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"...l........",
				"..lk.l......",
				"..lkklk....l",
				"..kkkkkabblk",
				"...KKKbabbkk",
				".......babal",
				".......bbblk",
				".......kkkkk",
				".......bcbcb",
			],
			{ palettes: PALETTES },
		),
		{ l: "k", k: "K", a: "b", b: "c" },
	),
};
