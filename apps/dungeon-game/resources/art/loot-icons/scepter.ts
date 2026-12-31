/**
 * The icon of the scepter in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { grip, crystal } from "./strokes";
import { CRYSTAL_ICONS } from "./weapon-colors";

/** A crystal in a crown of metal, over a shaft for one hand. */
export const SCEPTER = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		let away = Math.hypot(along - 21, aside);
		if (along < 5) return null;
		if (away <= 3) return crystal(aside);
		if (along < 7) return off <= 2 ? "g" : null;
		if (along < 14) return grip(off, along % 4 < 2);
		if (along < 17) return off <= 3 ? "g" : null;
		if (away > 4.4 && away < 6.4 && along < 23) return aside <= 0 ? "g" : "G";
		return null;
	}),
	{ palettes: CRYSTAL_ICONS },
);
