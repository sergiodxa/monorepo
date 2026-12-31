/**
 * What the set of Morrigan puts on the body, as the character wears it. From behind it is the front without its
 * gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { PALETTES } from "../god-palettes/morrigan";
import { mirrored } from "../mirrored";

/** What the set of Morrigan puts on the body. */
export const MORRIGAN_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#5c5884", "#38345c", "#201c38"],
	gems: { r: "f" },
	front: mirrored(
		Bitmap.parse(
			[
				"....ll......",
				"...lffl.....",
				"..lffFffl...",
				"..ffFffFffFr",
				".fFfF..FfFfr",
				".fF....lfFfF",
				".......FflFf",
				".......SsSsr",
				".......fFfFf",
			],
			{ palettes: PALETTES },
		),
		{ l: "f", f: "F", s: "S" },
	),
	side: Bitmap.parse(
		[
			"..........ll............",
			".........lffl...........",
			"........lffFffl.........",
			".......lffFffFfr........",
			".......fFfFfFfFr........",
			".......fFl..lfFf........",
			"........fF..FfFf........",
			"........SsSsSsSr........",
			"........fFfFfFfF........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"....ll......",
				"...lffl.....",
				"..lffFfflffl",
				"..ffFlfFffFf",
				".fFfFffFflFf",
				".fF....lfFfF",
				".......FflFf",
				".......lfFfl",
				".......fFfFf",
			],
			{ palettes: PALETTES },
		),
		{ l: "f", f: "F", s: "S" },
	),
	behind: {
		down: mirrored(
			Bitmap.parse(
				[
					"............",
					"..f.........",
					".fFf........",
					".fFfF.......",
					"fFfFf.......",
					"fFffF.......",
					"fFfFfF......",
					"fFffFf......",
					"ffFfFf......",
					".fFfFf......",
				],
				{ palettes: PALETTES },
			),
		),
		side: Bitmap.parse(
			[
				"........................",
				".....f..................",
				"....fFf.................",
				"....fFf.................",
				"....ffF.................",
				"....fFf.................",
				"....fFfF................",
				"....ffFf................",
				"....fFfF................",
				"....ffF.................",
			],
			{ palettes: PALETTES },
		),
		up: mirrored(
			Bitmap.parse(
				[
					"............",
					"..f.........",
					".fFf........",
					".fFfF.......",
					"fFfFf.......",
					"fFffF.......",
					"fFfFfF......",
					"fFffFf......",
					"ffFfFf......",
					".fFfFf......",
				],
				{ palettes: PALETTES },
			),
		),
	},
};
