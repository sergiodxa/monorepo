/**
 * A flake: a dot when it is far and a small cross when it is near. Shared by the animations of the magic of
 * ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";

/** A flake: a dot when it is far and a small cross when it is near. */
export function flake([x, y]: Point, size: number): Shape[] {
	if (size < 0.6) return [ball(x, y, 0.6, 0.6, "i")];
	return [
		limb(
			[
				[x - size, y],
				[x + size, y],
			],
			0.45,
			0.45,
			"w",
		),
		limb(
			[
				[x, y - size],
				[x, y + size],
			],
			0.45,
			0.45,
			"w",
		),
	];
}
