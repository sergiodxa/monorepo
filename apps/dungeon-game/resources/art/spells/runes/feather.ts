/**
 * A feather that falls or flies, by its middle, its turn in radians and half of its length. Shared by the
 * animations of the magic of runes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { limb } from "../../creatures/figure";

/** A feather that falls or flies, by its middle, its turn in radians and half of its length. */
export function feather([x, y]: Point, turn: number, long: number, key: string): Shape {
	let [across, down] = [Math.cos(turn) * long, Math.sin(turn) * long];
	return limb(
		[
			[x - across, y - down],
			[x + across, y + down],
		],
		0.5,
		1.3,
		key,
	);
}
