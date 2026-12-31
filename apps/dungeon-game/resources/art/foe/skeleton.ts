/**
 * The skeleton of the first floors, which archers and guards share: its walk, and the breath it takes as it waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { BONES } from "./colors";
import { OTHER_STEP, SHINS, standing, STEP, WALK } from "./shins";

/** Everything over the shins. */
const BODY = Bitmap.parse(
	[
		"................",
		".....oooooo.....",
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
		"......obbo......",
		"...oobbbbbBoo...",
		"..obooobboooBo..",
		"..obobbbbbBoBo..",
		"..obooobboooBo..",
		"...o.obbbBo.o...",
		"....obbooBBo....",
	],
	{ palettes: BONES },
);

/** The skeleton: standing, sunk as it breathes, and at each step, which drops it a pixel as its weight shifts. */
export const SKELETON = new Sprite({
	frames: {
		stand: standing(BODY, SHINS, 0),
		sunk: standing(BODY, SHINS, 1),
		left: standing(BODY, STEP, 1),
		right: standing(BODY, OTHER_STEP, 1),
	},
});

/** The walk, in four frames. */
export const SKELETON_FRAMES = WALK.map((name) => SKELETON.frame(name));
