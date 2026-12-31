/**
 * Drawings that are the same on both sides of their middle, but for the light: only the left half is written, and the
 * right one is its reflection in darker colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A whole drawing from its left half, with what each color turns into on the side away from the light. */
export function mirrored<Color extends string, Name extends string>(
	left: Bitmap<Color, Name>,
	shade?: Readonly<Partial<Record<NoInfer<Color>, NoInfer<Color>>>>,
): Bitmap<Color, Name> {
	let { height, width } = left;
	let right = left
		.flipX()
		.paint((_x, _y, color) => (color === null ? null : (shade?.[color] ?? color)));
	return left
		.crop({ x: 0, y: 0, width: width * 2, height })
		.stamp(right, width + right.anchor.x, right.anchor.y);
}
