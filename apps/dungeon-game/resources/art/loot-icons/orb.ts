/**
 * The icon of the orb that casts spells, in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { trace } from "../icon-lines";

import { FOCUS_ICONS } from "./focus-colors";

/** The colors of the rest, with a glint of plain white on its glass. */
const PALETTES = {
	...FOCUS_ICONS,
	default: { ...FOCUS_ICONS.default, w: "#ffffff" },
	steel: { ...FOCUS_ICONS.steel, w: "#ffffff" },
	orichalcum: { ...FOCUS_ICONS.orichalcum, w: "#ffffff" },
};

/** A crystal ball on its stand. */
export const ORB = Bitmap.parse(
	trace((x, y) => {
		let away = Math.hypot(x - 7.5, y - 6.5);
		if (away <= 5) {
			if (Math.hypot(x - 5.5, y - 4.5) < 1) return "w";
			let lean = x + y - 14;
			if (lean < -2) return "x";
			return lean > 3 ? "z" : "y";
		}
		let off = Math.abs(x - 7.5);
		if (y === 12) return off < 4 ? "g" : null;
		if (y === 13) return off < 3 ? "G" : null;
		if (y === 14) return off < 5 ? "g" : null;
		return y > 8 && y < 12 && off > 4 && off < 6 && away < 6.4 ? "G" : null;
	}),
	{ palettes: PALETTES },
);
