/**
 * The icon of the hammer in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { grip } from "./strokes";
import { METAL_ICONS } from "./weapon-colors";

/** A hammer of war. */
export const HAMMER = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		if (along < 2 || along > 24) return null;
		if (along < 14) return grip(off, along % 6 < 3);
		if (off > 7 || (off === 7 && (along < 16 || along > 22))) return null;
		if (off === 5) return "G";
		if (along >= 18 && along <= 20 && off <= 1) return "r";
		if (along > 21) return "b";
		return along < 17 ? "A" : "a";
	}),
	{ palettes: METAL_ICONS },
);
