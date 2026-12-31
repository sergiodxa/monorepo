/**
 * Drops thrown out of a middle, which climb and fall back as a share of the splash passes. Shared by the
 * animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Drops thrown out of a middle, which climb and fall back as a share of the splash passes. */
export function spray(
	count: number,
	far: number,
	high: number,
	share: number,
	series: number,
): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let way = around((index + scatter(index, series)) / count, 1, 0.6);
		let out = far * (0.3 + share * 0.7) * (0.6 + scatter(index, series + 1) * 0.4);
		let up =
			Math.sin(Math.min(1, share * 1.1) * Math.PI) * high * (0.5 + scatter(index, series + 2));
		let size = (0.9 + scatter(index, series + 3) * 1.3) * (1.1 - share * 0.5);
		return ball(way[0] * out, way[1] * out - up, size, size * 1.2, "ij");
	});
}
