/**
 * The bubbles of foam that ride a crest, by a line of places, each frame a little further. Shared by the
 * animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { scatter } from "../effect";

/** The bubbles of foam that ride a crest, by a line of places, each frame a little further. */
export function foamOn(
	places: ReadonlyArray<Point>,
	size: number,
	frame: number,
	series: number,
): Shape[] {
	return places.map(([x, y], index) => {
		let beat = Math.sin((frame / 4 + scatter(index, series)) * Math.PI * 2);
		let grown = size * (0.8 + scatter(index, series + 1) * 0.4 + beat * 0.14);
		return ball(x, y + beat * 0.7, grown, grown * 0.86, "wwi");
	});
}
