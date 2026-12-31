/**
 * Pieces of a rock that broke, wet, which fly as far as asked. Shared by the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { around, scatter, splinter } from "../effect";

/** Pieces of a rock that broke, wet, which fly as far as asked. */
export function shards(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = (index + scatter(index, series)) / count;
		let out = far * (0.25 + Math.sqrt(share) * 0.7) * (0.7 + scatter(index, series + 1) * 0.3);
		let [x, y] = around(turn, out, 0.7);
		let up = Math.sin(share * Math.PI) * 6 * scatter(index, series + 2);
		return splinter([x, y - up], turn, 3.6 * (1.1 - share * 0.5), 1.7, "e", "R");
	}).flat();
}
