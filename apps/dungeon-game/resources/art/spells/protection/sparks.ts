/**
 * Sparks of bronze that fly from a middle and slow down. Shared by the animations of the magic of protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Sparks of bronze that fly from a middle and slow down. */
export function sparks(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.6 + scatter(index, series) * 0.4);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.85);
		let size = 1.5 * (1.15 - share);
		return ball(x, y, size, size, index % 3 === 0 ? "w" : "y");
	});
}
