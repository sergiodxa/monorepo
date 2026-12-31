/**
 * A leaf by its middle, its angle in turns and half of its length, with a vein of light. Shared by the
 * animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { flat, limb } from "../../creatures/figure";
import { around } from "../effect";

/** A leaf by its middle, its angle in turns and half of its length, with a vein of light. */
export function leaf(x: number, y: number, turn: number, long: number, key: string): Shape[] {
	let [dx, dy] = around(turn, long);
	let [sx, sy] = [-dy * 0.5, dx * 0.5];
	return [
		flat(
			[
				[x - dx, y - dy],
				[x + sx, y + sy],
				[x + dx, y + dy],
				[x - sx, y - sy],
			],
			key,
		),
		limb(
			[
				[x - dx * 0.6, y - dy * 0.6],
				[x + dx * 0.6, y + dy * 0.6],
			],
			0.3,
			0.3,
			"i",
		),
	];
}
