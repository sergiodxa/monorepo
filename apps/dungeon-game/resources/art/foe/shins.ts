/**
 * The legs of everything made of bones, and how a body stands and walks on them: it drops a pixel each time a foot
 * leaves the floor, as its weight shifts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BONES } from "./colors";

/** Standing shins. */
export const SHINS = Bitmap.parse(
	["....obo..oBo....", "....obo..oBo....", "....obo..oBo....", "...obbo..oBBo..."],
	{ palettes: BONES },
);

/** Shins with one foot up. */
export const STEP = Bitmap.parse(
	["....obo..oBo....", "...obbo..oBo....", "...oooo..oBo....", ".........oBBo..."],
	{ palettes: BONES },
);

/** Shins with the other foot up. */
export const OTHER_STEP = STEP.flipX();

/** A body of bones over its shins, in its own colors. One that drops a pixel hides the end of its spine. */
export function standing(
	body: Bitmap<any, any>,
	shins: Bitmap<any, any>,
	drop: 0 | 1,
): Bitmap<any, any> {
	let { height, width } = body;
	return new Bitmap({ width, height: height + shins.height, palettes: body.palettes })
		.stamp(body.crop({ x: 0, y: 0, width, height: height - drop }), 0, drop)
		.stamp(shins, shins.anchor.x, height);
}

/** The names of the four frames of a walk, in their order. */
export const WALK = ["stand", "left", "stand", "right"] as const;
