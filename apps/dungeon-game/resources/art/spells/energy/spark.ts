/**
 * A spark with four points. Shared by the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";

/** A spark with four points. */
export function spark([x, y]: Point, size: number, key: string): Shape[] {
	let thin = size * 0.26;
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
				[x - size, y],
				[x, y - thin],
				[x + size, y],
				[x, y + thin],
			],
			key,
		),
	];
}
