/**
 * The stone on the pedestal at home until a god is chosen: a block nobody has carved yet, with the marks of a chisel
 * and an offering before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, SIZE } from "../carving";
import { band, grain, Sketch } from "../sketch";

import { statueOf } from "./statue";
import { SCRATCH } from "./uncarved/scratch";

/** Carves the block. */
function carveBlock(): Sketch {
	let sketch = new Sketch(SIZE.height, SIZE.width);
	let edge = (y: number) =>
		9.5 + Math.min(2.5, (y - 14) * 0.35) + (grain(y >> 2, 0, 302) - 0.5) * 2.4;
	carveBase(sketch).each((x, y) => {
		let across = x - 21.5;
		let top = 14 + Math.abs(across + 3) * 0.55 + grain(x >> 2, 0, 303) * 2;
		if (y < top || y > 47 || Math.abs(across) > edge(y) + 1) return null;
		if (y < top + 1 || y > 46 || Math.abs(across) > edge(y)) return "o";
		let facet = across + (y - 30) * 0.28;
		if (y < top + 4) return facet < 3 ? "c" : "b";
		if (Math.abs(facet + 3) < 0.7 || Math.abs(facet - 5) < 0.6) return "D";
		let tone = band(
			facet,
			[
				[-3, "b"],
				[5, "a"],
			],
			"A",
		);
		return grain(x >> 1, y >> 1, 304) < 0.1 ? "A" : tone;
	});
	for (let [x, y] of [
		[15, 24],
		[18, 29],
		[23, 22],
		[22, 36],
		[27, 31],
		[14, 38],
	] as const)
		sketch.stamp(SCRATCH, x, y);
	return sketch;
}

/** The block nobody has carved yet. */
export const UNCARVED = statueOf(carveBlock());
