/**
 * The icon of the chakram in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { blade } from "./strokes";
import { METAL_ICONS } from "./weapon-colors";

/** A sharp ring, wrapped in leather where the hand takes it. */
export const CHAKRAM = Bitmap.parse(
	slant((along, aside) => {
		let away = Math.hypot(along - 14, aside);
		if (away > 11 || away < 7) return null;
		let isWrapped = along < 8 && Math.abs(aside) < 5;
		if (isWrapped && away < 10.4) return Math.trunc(aside + 20) % 3 === 0 ? "K" : "k";
		return blade(Math.trunc((away > 9 ? aside * 2 - along + 14 : along - 14 - aside * 2) / 7));
	}),
	{ palettes: METAL_ICONS },
);
