/**
 * Leaves and dust carried around, each at its own distance. Shared by the animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Leaves and dust carried around, each at its own distance. */
export function carried(radius: number, count: number, spin: number, from = 0.3): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let far = radius * (from + scatter(index, 31) * (0.92 - from));
		let [x, y] = around(scatter(index, 32) + spin, far);
		let size = 0.6 + scatter(index, 33) * 0.7;
		return ball(x, y - scatter(index, 34) * 5, size * 1.4, size, index % 3 === 0 ? "J" : "j");
	});
}
