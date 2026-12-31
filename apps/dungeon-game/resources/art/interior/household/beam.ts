/**
 * The wood of the furniture of a home, lit from its upper left corner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sketch, grain } from "../../sketch";

/** Fills a piece of wood, lit from its upper left corner. */
export function beam(sketch: Sketch, x: number, y: number, width: number, height: number): Sketch {
	return sketch.each((column, row) => {
		let [across, down] = [column - x, row - y];
		if (across < 0 || down < 0 || across >= width || down >= height) return null;
		if (across === 0 || down === 0) return "E";
		if (across === width - 1 || down === height - 1) return "G";
		return grain(column >> 3, row >> 1, 241) < 0.18 ? "G" : "F";
	});
}
