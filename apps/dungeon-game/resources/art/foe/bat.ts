/**
 * The bat of the first floors, put together from its body, one wing and its mirror.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { FUR } from "./colors";

/** A round body and its face, between the wings. */
const BODY = Bitmap.parse(
	[
		".o......o.",
		"obo....obo",
		"obboooobBo",
		"obbbbbbbBo",
		"oboebbeobo",
		"oboobboobo",
		"obbbbbbbBo",
		"oBBooooBBo",
		".oBbBBbBo.",
		"..oBBBBo..",
		"...oooo...",
	],
	{ palettes: FUR },
);

/** The left wing raised. */
const WING_UP = Bitmap.parse(
	[
		".oo....",
		"obbo...",
		"obBbo..",
		"obBBbo.",
		"oBbBBbo",
		"oBbBBBb",
		"oBooBBb",
		".o.oBBo",
		"....oo.",
	],
	{ palettes: FUR },
);

/** The left wing stretched out. */
const WING_OUT = Bitmap.parse(
	[
		".......",
		".......",
		".......",
		".oooooo",
		"obbbbbb",
		"oBBbBBb",
		"oBBbBBB",
		"oBooBBB",
		".o..oBo",
		".....o.",
	],
	{ palettes: FUR },
);

/** The left wing beating down. */
const WING_DOWN = Bitmap.parse(
	[
		".......",
		".......",
		".......",
		".......",
		"....ooo",
		"..oobbb",
		".obbBbB",
		"obBBbBB",
		"obBbBBo",
		"obBbBo.",
		"oBooo..",
		"oBo....",
		".o.....",
	],
	{ palettes: FUR },
);

/** Joins a bat from one wing and its mirror, with the body as many pixels down as the wings are up. */
function flying(wing: Bitmap<any, any>, drop: number): Bitmap<any, any> {
	let width = wing.width * 2 + BODY.width;
	return new Bitmap({ width, height: 14, palettes: FUR })
		.stamp(wing, 0, 0)
		.stamp(wing.flipX(), width, 0)
		.stamp(BODY, wing.width, drop);
}

/** The bat, by where its wings are. */
export const BAT = new Sprite({
	frames: { up: flying(WING_UP, 2), out: flying(WING_OUT, 1), down: flying(WING_DOWN, 0) },
});

/** A wingbeat, in four frames. */
export const BAT_FRAMES = (["up", "out", "down", "out"] as const).map((name) => BAT.frame(name));
