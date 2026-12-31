/**
 * A star with five points, as large as it is asked for. Shared by the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { around } from "../effect";

/** A star with five points, as large as it is asked for. */
export function star([x, y]: Point, size: number, key: string, turned = 0): Shape {
	return flat(
		Array.from({ length: 10 }, (_, index): Point => {
			let [across, down] = around(index / 10 - 0.25 + turned, index % 2 === 0 ? size : size * 0.45);
			return [x + across, y + down];
		}),
		key,
	);
}
