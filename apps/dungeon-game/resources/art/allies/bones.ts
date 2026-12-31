/**
 * What the warrior, the archer and the mage share: their colors, the skull under what they wear, and the walk of those
 * who have legs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { OTHER_STEP, SHINS, standing, STEP, WALK } from "../foe/shins";

/** Bone, the cloth over it, and the light of what moves them. */
export const ALLY_COLORS = {
	default: {
		o: "#0e2228",
		b: "#f0ecd0",
		B: "#b0a888",
		e: "#7dffe0",
		t: "#2fae96",
		T: "#1c6c68",
		w: "#d0fff0",
		m: "#a8dcd8",
		M: "#5c9ca4",
		h: "#6a4a3a",
	},
} as const;

/** The skull of the warrior and the archer. */
export const SKULL = Bitmap.parse(
	[
		"...oobbbbbboo...",
		"..obbbbbbbbbBo..",
		"..obbbbbbbbbBo..",
		".obbbbbbbbbbbBo.",
		".obbooobbooobBo.",
		".obboeobboeobBo.",
		".obbooobbooobBo.",
		"..oBbbboobbbBo..",
		"...oBbbbbbbBo...",
		"...obobobobBo...",
		"....oooooooo....",
	],
	{ palettes: ALLY_COLORS },
);

/** The four frames of a walk of a body over its shins. */
export function walking(body: Bitmap<any, any>): Bitmap<any, any>[] {
	let steps = new Sprite({
		frames: {
			stand: standing(body, SHINS, 0),
			left: standing(body, STEP, 1),
			right: standing(body, OTHER_STEP, 1),
		},
	});
	return WALK.map((name) => steps.frame(name));
}
