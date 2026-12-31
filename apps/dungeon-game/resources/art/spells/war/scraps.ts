/**
 * Sparks and scraps of red that fly from a middle and slow down. Shared by the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Sparks and scraps of red that fly from a middle and slow down. */
export function scraps(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.6 + scatter(index, series) * 0.4);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.85);
		let size = 1.6 * (1.1 - share);
		return ball(x, y, size, size, index % 3 === 0 ? "y" : "r");
	});
}
