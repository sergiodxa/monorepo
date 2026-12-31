/**
 * What the set of Hephaestus puts on the head, as the character wears it. From behind it is the front without its
 * gems.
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
		q: "#b87848",
		Q: "#744430",
		m: "#a0a8b8",
		M: "#586078",
		e: "#ffb040",
		E: "#e85028",
		w: "#fff4b0",
	},
};

/** What the set of Hephaestus puts on the head. */
export const HEPHAESTUS_HEAD: CrownShape = {
	colors: PALETTES.default,
	gems: { e: "q", E: "Q", w: "q", m: "q", M: "Q" },
	front: mirrored(
		Bitmap.parse(["..mmm..", ".mmwem.", ".mweEMm", "qmeEEMM", "qqMMMqm", "QQQQQQQ"], {
			palettes: PALETTES,
		}),
		{ q: "Q", m: "m" },
	),
	side: Bitmap.parse(
		[
			".........mmm..",
			"........mmwem.",
			"........mweEEM",
			"qqqqqqqqmeEEEM",
			"qQqqQqqQqMMMM.",
			"QQQQQQQQQQQQQQ",
		],
		{ palettes: PALETTES },
	),
};
