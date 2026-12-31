/**
 * Sparks that leave a middle and fall as they cool. Shared by the animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

import { heatOf } from "./heat-of";

/** Sparks that leave a middle and fall as they cool. */
export function sparks(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.55 + scatter(index, series) * 0.45);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.8);
		let fallen = share * share * far * 0.35;
		let size = 1.3 * (1.15 - share);
		return ball(x, y + fallen, size, size, heatOf(share));
	});
}
