/**
 * The breastplate made from Ladon, as the character wears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { mirrored } from "../mirrored";

import { PALETTES } from "./ladon-palette";

/** The breastplate made from Ladon. */
export const LADON_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#74b858", "#40803c", "#24502c"],
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"...g.qq.....",
				"..ghqqQQ....",
				"..hGqQqQhghg",
				"...GQQQghghy",
				"....Q..hgGyY",
				".......ghGYY",
				".......qqqQz",
				".......GhGhG",
			],
			{ palettes: PALETTES },
		),
		{ g: "h", h: "G", q: "Q", y: "Y" },
	),
	side: Bitmap.parse(
		[
			"........................",
			".........gqq............",
			"........hgqqQ...........",
			"........GhqQqQgh........",
			"........hQQQQhgh........",
			"........gh..ghyY........",
			"........hG..hgYz........",
			"........qqQqqQqQ........",
			"........GhGhGhGh........",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[
				"............",
				"...g.qq.....",
				"..ghqqQQ....",
				"..hGqQqQhghq",
				"...GQQQghghq",
				"....Q..hghgQ",
				".......ghghq",
				".......qqqQQ",
				".......GhGhG",
			],
			{ palettes: PALETTES },
		),
		{ g: "h", h: "G", q: "Q" },
	),
};
