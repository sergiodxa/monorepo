/**
 * A drop of water that falls, for whoever is soaked and for what the spells of water leave in the air.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat } from "../../creatures/figure";

/** A drop of water that falls, by its middle, with the light on its left. */
export function drop([x, y]: Point, size: number): Shape[] {
	return [
		flat(
			[
				[x, y - size * 2.3],
				[x + size, y],
				[x - size, y],
			],
			"j",
		),
		ball(x, y, size, size, "ijJ"),
		ball(x - size * 0.35, y - size * 0.2, size * 0.3, size * 0.3, "w"),
	];
}
