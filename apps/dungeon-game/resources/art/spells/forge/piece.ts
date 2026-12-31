/**
 * A piece of armor in the air: a plate, a glove or a helmet, turned as it goes. Shared by the animations of
 * the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";

/** A piece of armor in the air: a plate, a glove or a helmet, turned as it goes. */
export function piece([x, y]: Point, kind: number, size: number): Shape[] {
	if (kind % 3 === 0) {
		return [
			ball(x, y, 4.2 * size, 3.6 * size, "smM"),
			limb(
				[
					[x - 2 * size, y],
					[x + 2 * size, y],
				],
				0.7,
				0.7,
				"R",
			),
		];
	}
	if (kind % 3 === 1) return [ball(x, y, 3.2 * size, 2.4 * size, "smM")];
	return [
		limb(
			[
				[x - 2.4 * size, y - 1],
				[x + 2.4 * size, y + 1],
			],
			1.7 * size,
			1.4 * size,
			"smM",
		),
	];
}
