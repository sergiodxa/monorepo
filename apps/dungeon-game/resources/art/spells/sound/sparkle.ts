/**
 * A star with four points. Shared by the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { around } from "../effect";

/** A star with four points. */
export function sparkle([x, y]: Point, size: number, key: string): Shape {
	return flat(
		Array.from({ length: 8 }, (_, index): Point => {
			let [across, down] = around(index / 8, index % 2 === 0 ? size : size * 0.32);
			return [x + across, y + down];
		}),
		key,
	);
}
