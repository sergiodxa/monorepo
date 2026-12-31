/**
 * Sparks that fly off a blow on metal, each as a short line. Shared by the animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { limb } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Sparks that fly off a blow on metal, each as a short line. */
export function sparks(
	count: number,
	from: number,
	to: number,
	share: number,
	series: number,
): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = (index + scatter(index, series) * 0.8) / count;
		let far = from + (to - from) * Math.sqrt(share) * (0.6 + scatter(index, series + 1) * 0.4);
		return limb(
			[around(turn, far * 0.72), around(turn, far)],
			0.5,
			1.1 * (1.1 - share),
			index % 3 === 0 ? "w" : "y",
		);
	});
}
