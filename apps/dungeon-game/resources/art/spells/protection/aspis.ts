/**
 * A round shield by its middle, with the eyes of an owl on it. Shared by the animations of the magic of
 * protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat } from "../../creatures/figure";

import type { Bronze } from "./bronze";

/**
 * A round shield by its middle, with the eyes of an owl on it. `turned` narrows it from the front, at 1, to its
 * edge, at 0.
 */
export function aspis(
	[x, y]: Point,
	size: number,
	turned: number,
	{ face, pupil, rim, sign }: Bronze,
): { body: Shape[]; marks: Shape[] } {
	let wide = size * Math.max(0.3, turned);
	let eye = (side: number): Shape[] => [
		ball(x + side * wide * 0.34, y - size * 0.1, wide * 0.25, size * 0.25, sign),
		ball(x + side * wide * 0.34, y - size * 0.1, wide * 0.1, size * 0.11, pupil),
	];
	let beak = flat(
		[
			[x - wide * 0.13, y + size * 0.1],
			[x + wide * 0.13, y + size * 0.1],
			[x, y + size * 0.48],
		],
		sign,
	);
	return {
		body: [ball(x, y, wide, size, rim), ball(x, y, wide * 0.76, size * 0.76, face)],
		marks:
			turned < 0.55 ? [ball(x, y, wide * 0.3, size * 0.3, sign)] : [...eye(-1), ...eye(1), beak],
	};
}
