/**
 * The icon of the weapon of Tiamat as a long sword, worked out from how far each pixel is along its blade.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE, slant } from "../../icon-lines";

import { FANG_COLORS } from "./colors";

/** The key of the blade of its icon at some distance from its bent middle. */
function bladeAt(along: number, aside: number): string | null {
	let off = aside - Math.sin(((along - 11) / 17) * Math.PI) * 1.6;
	if (Math.abs(off) > Math.min(2.2, (29 - along) * 0.4)) return null;
	if (off < -0.7) return "b";
	return off < 0.8 ? "a" : "A";
}

/** The key of its guard at some distance from the middle: a gem between two arms of gold. */
function guardAt(wide: number): string | null {
	if (wide <= 1) return "r";
	return wide <= 5 ? "g" : null;
}

/** The icon of the long sword, from the lower left corner to the upper right one. */
const ROWS = slant((along, aside) => {
	if (along >= 12 && along <= 28) return bladeAt(along, aside);
	let wide = Math.abs(aside);
	if (along >= 10 && along < 12) return guardAt(wide);
	if (along < 2 || along > 28 || wide > 1) return null;
	if (along < 4) return "g";
	return along % 4 < 2 ? "k" : "K";
});

/** The curved blade, with a gem between two arms of gold. */
export const FANG_LONG_SWORD_ICON = Bitmap.parse(ROWS, {
	palettes: { default: { ...FANG_COLORS, o: EDGE } },
});
