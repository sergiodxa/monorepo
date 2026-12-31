/**
 * The icon of the staff in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { grip, crystal } from "./strokes";
import { CRYSTAL_ICONS } from "./weapon-colors";

/** A crystal in a fork of wood, over a long shaft. */
export const STAFF = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		let away = Math.hypot(along - 24, aside);
		if (along < 2) return null;
		if (away <= 3) return crystal(aside);
		if (along < 14) return grip(off, aside <= 0);
		if (along < 17) return off <= 3 ? "g" : null;
		if (away > 4.4 && away < 7 && along < 27) return aside <= 0 ? "k" : "K";
		return null;
	}),
	{ palettes: CRYSTAL_ICONS },
);
