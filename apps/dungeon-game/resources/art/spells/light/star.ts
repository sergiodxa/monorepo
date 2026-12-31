/**
 * A star with four points, longer up and down. Shared by the animations of the magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";

/** A star with four points, longer up and down. */
export function star([x, y]: Point, size: number, key: string): Shape[] {
	let thin = size * 0.24;
	return [
		flat(
			[
				[x, y - size],
				[x + thin, y],
				[x, y + size],
				[x - thin, y],
			],
			key,
		),
		flat(
			[
				[x - size * 0.72, y],
				[x, y - thin],
				[x + size * 0.72, y],
				[x, y + thin],
			],
			key,
		),
	];
}
