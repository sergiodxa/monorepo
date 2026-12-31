/**
 * The breastplate made from Leviathan, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./leviathan-palette";

/** The breastplate made from Leviathan. */
export const LEVIATHAN_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#4c90e8", "#2454b0", "#182c6c"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"....ue......",
				"..ueeeef....",
				".ueefeefabaa",
				"..feffebabuu",
				"...f.f.baeee",
				".......abuuu",
				".......beeee",
				".......cbuuu",
			],
			{ palettes: PALETTES },
		),
		{ u: "u", e: "e", a: "b", b: "c" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"........ueee............",
			".......ueefeef..........",
			"......ueefeefeau........",
			"........feffefue........",
			"........af.f.bue........",
			"........ba..abeu........",
			"........babbabue........",
			"........ccbccbeu........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"....ue......",
				"..ueeeef...e",
				".ueefeefabau",
				"..feffebabae",
				"...f.f.babau",
				".......ababe",
				".......babau",
				".......cbcbe",
			],
			{ palettes: PALETTES },
		),
		{ u: "e", e: "f", a: "b", b: "c" },
	),
};
