/**
 * A feather by its foot, the way it points in turns, and its length. Shared by the animations of the magic of
 * portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat, limb } from "../../creatures/figure";
import { around } from "../effect";

/** A feather by its foot, the way it points in turns, and its length. */
export function feather([x, y]: Point, turn: number, long: number): Shape[] {
	let [dx, dy] = around(turn, long);
	let [sx, sy] = around(turn + 0.25, long * 0.24);
	let vane = flat(
		[
			[x, y],
			[x + dx * 0.45 + sx, y + dy * 0.45 + sy],
			[x + dx, y + dy],
			[x + dx * 0.5 - sx, y + dy * 0.5 - sy],
		],
		"w",
	);
	return [
		vane,
		limb(
			[
				[x, y],
				[x + dx * 0.8, y + dy * 0.8],
			],
			0.35,
			0.25,
			"b",
		),
	];
}
