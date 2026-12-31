/**
 * A plate with six sides. Shared by the animations of the magic of the body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { around } from "../effect";

/** The plates of a hard skin, by the place of their middle around the body. */
export const PLATES: ReadonlyArray<Point> = [
	[-9, -18],
	[9, -18],
	[-11, -9],
	[11, -9],
	[-8, -1],
	[8, -1],
	[0, -25],
];

/** A plate with six sides. */
export function plate([x, y]: Point, size: number, key: string): Shape {
	return flat(
		Array.from({ length: 6 }, (_, index): Point => {
			let [across, down] = around(index / 6 + 1 / 12, size);
			return [x + across, y + down];
		}),
		key,
	);
}
