/**
 * The crystal that grows out of a wall, drawn over its face.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TileSet } from "../tiles";

import { Sketch, band } from "../sketch";

/** A cluster of crystal: shards with a lit side, a shaded one and a white edge where they meet. */
function drawVein(
	shards: ReadonlyArray<
		readonly [x: number, foot: number, height: number, width: number, lean: number]
	>,
): string[] {
	let sketch = new Sketch();
	for (let [x, foot, height, width, lean] of shards) {
		for (let up = -1; up <= height; up++) {
			let taper = Math.min(1, (height - up) / (width * 1.1));
			let half = Math.max(0.5, (width / 2) * taper);
			let middle = x + lean * (up / height);
			let [from, to] = [Math.round(middle - half), Math.round(middle + half)];
			sketch.fill(from - 1, foot - up, to - from + 2, 1, "0");
			if (up < 0 || up === height) continue;
			let ridge = Math.round(middle - half * 0.2);
			for (let at = from; at < to; at++) {
				let key = band(
					at,
					[
						[ridge, "2"],
						[ridge + 1, "1"],
					],
					"3",
				);
				sketch.fill(at, foot - up, 1, 1, up > height - 4 && key === "2" ? "1" : key);
			}
		}
	}
	return sketch.tile();
}

/** Crystal growing out of the bricks, drawn over a face. */
export const VEINS: TileSet = {
	"vein-0": drawVein([
		[12, 24, 9, 4, -3],
		[22, 24, 11, 5, 4],
		[16, 25, 17, 6, 0],
	]),
	"vein-1": drawVein([
		[20, 25, 13, 5, 2],
		[9, 25, 8, 4, -2],
		[14, 26, 10, 5, -1],
		[25, 26, 6, 3, 2],
	]),
	"vein-2": drawVein([
		[17, 21, 14, 5, 1],
		[22, 21, 8, 4, 3],
		[7, 27, 7, 4, -1],
		[11, 27, 5, 3, 1],
	]),
};
