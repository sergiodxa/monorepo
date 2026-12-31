/**
 * The icon of the trident in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { blade, grip } from "./strokes";
import { WOODEN_ICONS } from "./weapon-colors";

/** Three prongs with room between them, on a bar as wide as the icon lets it be. */
export const TRIDENT = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		if (along < 2 || along > 28) return null;
		if (along < 12) return grip(off, aside <= 0);
		if (along < 14) return off <= 7 ? "g" : null;
		if (off <= 1) return along === 28 && off === 1 ? null : blade(aside);
		return off >= 6 && off <= 7 && along <= 22 ? blade(off - 6 - Number(aside < 0)) : null;
	}),
	{ palettes: WOODEN_ICONS },
);
