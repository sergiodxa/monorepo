/**
 * A crystal that stands on its foot and leans, with a lit side and a shaded one that let through what they
 * hold. Shared by the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";

/** A crystal that stands on its foot and leans, with a lit side and a shaded one that let through what they hold. */
export function crystal([x, y]: Point, wide: number, tall: number, lean: number): Shape[] {
	let top: Point = [x + lean, y - tall];
	let [left, right]: [Point, Point] = [
		[x - wide + lean * 0.7, y - tall + wide * 1.5],
		[x + wide + lean * 0.7, y - tall + wide * 1.9],
	];
	let ridge: Point = [x - wide * 0.1 + lean * 0.6, y - tall + wide * 2.2];
	return [
		flat([top, left, [x - wide, y], [x, y + wide * 0.4], ridge], "h"),
		flat([top, right, [x + wide, y], [x, y + wide * 0.4], ridge], "G"),
		flat([top, left, ridge], "w"),
		flat([top, right, ridge], "g"),
	];
}
