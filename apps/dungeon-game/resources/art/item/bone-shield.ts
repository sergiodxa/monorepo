/**
 * The shield of a guard from the front, in one piece and as it breaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { SHIELD } from "./shield-colors";

/**
 * A guard's battered round shield with a skull on it: whole, with its first cracks after a hit or two, and about to
 * break, split across with pieces of its rim gone.
 */
export const BONE_SHIELD = new Sprite({
	frames: {
		whole: Bitmap.parse(
			[
				"...oooooo...",
				"..obbbooao..",
				".obaaaaoaAo.",
				"obaawwwwaaAo",
				"obawwwwwWaAo",
				"oaawoowooWAo",
				"oaawoowooWAo",
				"oaaWwwwwWaAo",
				"orraowowoaAo",
				".orraaaaaAo.",
				"..orraaAAo..",
				"...oooooo...",
			],
			{ palettes: SHIELD },
		),
		cracked: Bitmap.parse(
			[
				"...oooooo...",
				"..obbbooao..",
				".obaaaaooAo.",
				"obaawwwoaaAo",
				"obawwwowWaAo",
				"oaawoowooWAo",
				"oaawoowooWAo",
				"oaaWwwwwWaAo",
				"ooraowowoaAo",
				".oroaaaaaAo.",
				"..oroaaAAo..",
				"...oooooo...",
			],
			{ palettes: SHIELD },
		),
		split: Bitmap.parse(
			[
				"...oooo.....",
				"..obbbo.....",
				".obaaao..oo.",
				"obaawwwoooAo",
				"obawwwowWaAo",
				"oaawoowooWAo",
				"oaawoowooWAo",
				"oaaWwwowWaAo",
				"ooraowooooAo",
				".oroaaaaoo..",
				"..oroo.oAo..",
				"...oo..ooo..",
			],
			{ palettes: SHIELD },
		),
	},
});
