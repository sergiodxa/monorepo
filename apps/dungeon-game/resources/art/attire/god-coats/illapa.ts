/**
 * What the set of Illapa puts on the body, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CoatShape } from "../coats";

import { PALETTES } from "../god-palettes/illapa";
import { mirrored } from "../mirrored";

/** What the set of Illapa puts on the body. */
export const ILLAPA_COAT: CoatShape = {
	colors: PALETTES.default,
	tones: ["#ffe070", "#e0a038", "#985c24"],
	gems: { w: "y" },
	front: mirrored(
		Bitmap.parse(
			[
				"............",
				"............",
				"...yYyY.....",
				"..YyYyYbybyw",
				"...bYb.YbYyw",
				".......byBwy",
				".......YbYwy",
				".......BBBBB",
				".......yYyYy",
				".......bBbBb",
			],
			{ palettes: PALETTES },
		),
		{ y: "Y", Y: "O", b: "B", B: "D" },
	),
	side: Bitmap.parse(
		[
			"........................",
			"........................",
			".........yYyY...........",
			"........bYyYybyb........",
			"........YbYbYbyw........",
			"........byb..ywy........",
			"........YbY..bwb........",
			"........BBBBBBBB........",
			"........yYyYyYyY........",
			"........bBbBbBbB........",
		],
		{ palettes: PALETTES },
	),
};
