/**
 * The shield of a guard from the side, in one piece and as it breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { SHIELD } from "./shield-colors";

/** A guard's shield held out toward the right and turned enough to show its skull: whole, cracked, and about to break. */
export const BONE_SHIELD_SIDE = new Sprite({
	frames: {
		whole: Bitmap.parse(
			[
				"..oooo...",
				".obbbao..",
				"obaaaaAo.",
				"obaawwwAo",
				"obawwwwWo",
				"oaawowoWo",
				"oaawowoWo",
				"oaaWwwwWo",
				"oraawowAo",
				"oraawowAo",
				"orraaaaAo",
				"orraaaAo.",
				".orraAAo.",
				"..oooo...",
			],
			{ palettes: SHIELD },
		),
		cracked: Bitmap.parse(
			[
				"..oooo...",
				".obbbao..",
				"obaaoaAo.",
				"obaaowwAo",
				"obawowwWo",
				"oaawowoWo",
				"oaawowoWo",
				"oaaWwwwWo",
				"oraawowAo",
				"ooaawowAo",
				"oroaaaaAo",
				"orroaaAo.",
				".orraAAo.",
				"..oooo...",
			],
			{ palettes: SHIELD },
		),
		split: Bitmap.parse(
			[
				"..ooo....",
				".obbo....",
				"obaaao.o.",
				"obaawoooo",
				"obawowwWo",
				"oaawowoWo",
				"oaawowoWo",
				"oaaWwowWo",
				"oraawooAo",
				"ooaawowo.",
				"oroaaaoo.",
				"orroaaAo.",
				".oroo.oo.",
				"..oo.....",
			],
			{ palettes: SHIELD },
		),
	},
});
