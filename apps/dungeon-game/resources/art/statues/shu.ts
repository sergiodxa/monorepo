/**
 * The statue of Shu at home and on the altars below, seen from the front: bare to the waist in a pleated
 * kilt, a tall feather on his brow and both arms up under the sky he holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Shu. */
function carveShu(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.each((x, y) => {
		let top = 3 + ((x - 21.5) / 9.5) ** 2 * 1.3;
		if (y < top || y > top + 5) return null;
		if (y < top + 1 || y > top + 4) return "o";
		if (x % 7 === 3 && y > top + 1.6 && y < top + 3) return "z";
		return y < top + 2.4 ? "i" : "I";
	});
	limb(sketch, [18, 38, 3.2], [17.5, 46, 2.8]);
	limb(sketch, [25, 38, 3.2], [25.5, 46, 2.8]);
	sketch.fill(15, 43, 6, 1, "y").fill(23, 43, 6, 1, "y");
	for (let side of [-1, 1]) {
		let at = (across: number) => 21.5 + across * side;
		limb(sketch, [at(7.5), 22, 3], [at(13), 18, 2.7]);
		limb(sketch, [at(13), 18, 2.6], [at(14.5), 11, 2.4]);
		sketch.fill(Math.round(at(14)) - 2, 14, 5, 1, "y");
	}
	robe(sketch, 21.5, [
		[19, 6],
		[21, 8],
		[25, 7.5],
		[31, 5.5],
	]);
	robe(
		sketch,
		21.5,
		[
			[30, 6],
			[33, 8],
			[41, 10],
		],
		8,
	);
	sketch
		.fill(15, 30, 13, 2, "y")
		.fill(15, 30, 8, 1, "z")
		.fill(20, 32, 3, 10, "o")
		.fill(21, 32, 2, 9, "y")
		.stamp([".yyyyyyyyy.", "yYyYyYyYyYy", ".yyyyyyyyy.", "...yyyyy..."], 16, 20);
	limb(sketch, [21.5, 14, 4.8], [21.5, 15, 4.4]);
	sketch
		.fill(15, 12, 3, 9, "o")
		.fill(16, 13, 1, 7, "D")
		.fill(25, 12, 3, 9, "o")
		.fill(26, 13, 1, 7, "D")
		.stamp(FACE, 18, 13)
		.fill(16, 11, 11, 2, "o")
		.fill(17, 11, 9, 1, "y")
		.stamp(
			["..ooo.", ".occbo", "occcbo", "ocbcbo", "occcao", ".ocbao", ".ocbo.", "..obo.", "..obo."],
			18,
			2,
		);
	return engrave(sketch, [
		".....yyyy.",
		"...yyzzyy.",
		"..yzzYzy..",
		".yzYzzy...",
		".yYyyy....",
		"yy........",
	]);
}

/** The statue of Shu. */
export const SHU = statueOf(carveShu());
