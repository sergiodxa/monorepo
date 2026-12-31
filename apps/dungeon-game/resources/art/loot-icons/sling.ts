/**
 * The icon of the sling in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { slant } from "../icon-lines";

import { blade } from "./strokes";
import { WOODEN_ICONS } from "./weapon-colors";

/** A stone in a leather pouch, with its two cords down to the loop the finger goes through. */
export const SLING = Bitmap.parse(
	slant((along, aside) => {
		let off = Math.abs(aside);
		let away = Math.hypot(along - 22, aside);
		if (away <= 3.6) return blade(Math.trunc((aside * 2 - along + 22) / 4));
		if (away <= 5.6 && along <= 23) return aside <= 0 ? "k" : "K";
		if (along <= 6) {
			let ring = Math.hypot(along - 4, aside);
			return ring > 1 && ring <= 3 ? "k" : null;
		}
		if (along > 18) return null;
		if (Math.abs(off - 1 - (along - 6) / 4) >= 0.8) return null;
		return aside <= 0 ? "k" : "K";
	}),
	{ palettes: WOODEN_ICONS },
);
