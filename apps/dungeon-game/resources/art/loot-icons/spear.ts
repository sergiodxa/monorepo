/**
 * The icon of the spear in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { blade, grip } from "./strokes";
import { WOODEN_ICONS } from "./weapon-colors";

/** A spear. */
export const SPEAR = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		if (along < 2 || along > 28) return null;
		if (along < 20) return grip(off, aside <= 0);
		if (along < 22) return off <= 2 ? "g" : null;
		return off <= Math.min(3, 28 - along) ? blade(aside) : null;
	}),
	{ palettes: WOODEN_ICONS },
);
