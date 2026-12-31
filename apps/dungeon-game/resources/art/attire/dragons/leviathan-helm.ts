/**
 * The helm made from Leviathan, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { mirrored } from "../mirrored";

import { PALETTES } from "./leviathan-palette";

/** The helm made from Leviathan. */
export const LEVIATHAN_HELM: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "a" },
	front: mirrored(
		Bitmap.parse(
			[
				".......u",
				".......e",
				"......ue",
				"e.....ef",
				"ue...aef",
				"eue.abaf",
				"feeabaay",
				".fffbbby",
				"..ffcccb",
			],
			{ palettes: PALETTES },
		),
		{ u: "e", e: "f", a: "b", b: "c" },
	),
	side: Bitmap.parse(
		[
			"......u.........",
			"....u.eu.u......",
			"..u.eueeuee.....",
			"..eueefeefee....",
			".ueefefefefea...",
			"eeefabaabaabaay.",
			".fefbaabaabaabyy",
			"..ffbbbbbbbbbbb.",
			"...fcccccccccc..",
		],
		{ palettes: PALETTES },
	),
};
