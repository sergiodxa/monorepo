/**
 * A sword with its point down on a place, sunk in the floor by a share of its blade. Shared by the animations
 * of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat, limb } from "../../creatures/figure";

/** A sword with its point down on a place, sunk in the floor by a share of its blade. */
export function sword([x, y]: Point, sunk: number, isHot: boolean): Shape[] {
	let long = 19 * (1 - sunk);
	let guard = y - long;
	let edge = isHot ? "f" : "s";
	let tip: Point[] = sunk > 0 ? [[x, y]] : [[x, y + 3]];
	return [
		flat(
			[
				[x - 2.2, guard],
				...tip.map(([a, b]): Point => [a - (sunk > 0 ? 2 : 0), b]),
				...tip.map(([a, b]): Point => [a, b]),
				[x, guard],
			],
			edge,
		),
		flat(
			[
				[x, guard],
				...tip,
				...tip.map(([a, b]): Point => [a + (sunk > 0 ? 2 : 0), b]),
				[x + 2.2, guard],
			],
			isHot ? "r" : "m",
		),
		limb(
			[
				[x - 5, guard],
				[x + 5, guard],
			],
			1.3,
			1.3,
			"r",
		),
		limb(
			[
				[x, guard - 1],
				[x, guard - 5.5],
			],
			1.1,
			1.1,
			"B",
		),
		ball(x, guard - 6.6, 1.6, 1.6, "f"),
	];
}
