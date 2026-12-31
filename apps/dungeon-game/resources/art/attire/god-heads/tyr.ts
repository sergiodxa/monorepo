/**
 * What the set of Tyr puts on the head, as the character wears it. From behind it is the front without its gems.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { CrownShape } from "../crown";

import { ON_FIGURE } from "../attire";
import { mirrored } from "../mirrored";

/** Its colors, by their letters. */
const PALETTES = {
	default: {
		...ON_FIGURE,
		l: "#eef4ff",
		m: "#a4b0c8",
		M: "#5c688c",
		b: "#4878e0",
		B: "#28408c",
		y: "#ffe070",
		Y: "#c08828",
	},
};

/** What the set of Tyr puts on the head. */
export const TYR_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { y: "m", Y: "M" },
	front: mirrored(
		Bitmap.parse(
			["......y", ".....yy", "....y.y", "l.....y", "ll.l..y", "mlmmmmy", "bbbbbbY", "MMMMMMM"],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", y: "y", b: "B" },
	),
	side: Bitmap.parse(
		[
			"............y.",
			"..........y.yy",
			"...........yyy",
			"l...l...l...y.",
			"ll.ll..ll..ly.",
			"mlmmlmmlmmlmyy",
			"bbbbbbbbbbbbYY",
			"MMMMMMMMMMMMMM",
		],
		{ palettes: PALETTES },
	),
	back: mirrored(
		Bitmap.parse(
			[".......", ".......", ".......", "l......", "ll.l..l", "mlmmlml", "bbbbbbb", "MMMMMMM"],
			{ palettes: PALETTES },
		),
		{ l: "m", m: "M", b: "B" },
	),
};
