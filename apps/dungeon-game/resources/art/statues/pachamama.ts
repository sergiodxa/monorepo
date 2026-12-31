/**
 * The statue of Pachamama at home and on the altars below, seen from the front: her skirt opens as a
 * terraced mountain, with a shawl over it, her braids and hat, and maize in her hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, FACE, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** Carves Pachamama. */
function carvePachamama(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	robe(sketch, 21.5, [
		[30, 8],
		[36, 11.5],
		[46, 17],
	]);
	sketch.each((x, y) => {
		let across = Math.abs(x - 21.5);
		let row = y + across * 0.16;
		let half = 8 + (y - 30) * 0.56;
		if (y < 32 || y > 45 || across > half - 0.8) return null;
		if (Math.abs(row - 37) < 0.6 || Math.abs(row - 43) < 0.6) return "y";
		return Math.abs(row - 38.2) < 0.6 || Math.abs(row - 44.2) < 0.6 ? "D" : null;
	});
	robe(
		sketch,
		21.5,
		[
			[18, 6],
			[21, 9.5],
			[29, 10.5],
			[34, 8],
		],
		4,
	);
	for (let step = 0; step < 9; step++) {
		sketch.fill(12 + step, 25 + step, 2, 1, "y").fill(30 - step, 25 + step, 2, 1, "y");
	}
	limb(sketch, [11.5, 25, 3], [14.5, 31, 2.5]);
	limb(sketch, [31.5, 25, 3], [28.5, 31, 2.5]);
	sketch.stamp(
		[
			"...ooo...",
			"..ozzyo..",
			"..ozyzyo.",
			"..oyzyYo.",
			"..ozyzYo.",
			"..oyzyYo.",
			"oboyyyoao",
			"obbooobao",
			".obbbaao.",
			"..ooooo..",
		],
		17,
		24,
	);
	limb(sketch, [15.5, 31.5, 2.2], [17, 32, 2.2]);
	limb(sketch, [27.5, 31.5, 2.2], [26, 32, 2.2]);
	limb(sketch, [21.5, 12.5, 4.8], [21.5, 13.5, 4.4]);
	for (let x of [14, 26]) {
		sketch.fill(x, 11, 3, 14, "o");
		for (let y = 12; y < 24; y++) sketch.fill(x + 1, y, 1, 1, y % 3 === 0 ? "D" : "A");
		sketch.fill(x + 1, 23, 1, 1, "y");
	}
	sketch
		.stamp(FACE, 18, 12)
		.stamp(
			[
				"......ooooooo......",
				".....obccbbaAo.....",
				".....obcbbbaAo.....",
				".....oyzyyzyYo.....",
				"..oooobbbbbaAoooo..",
				".obcccccbbbbbaaaAo.",
				"obbbbbbbaaaaaaAAADo",
				".ooooooooooooooooo.",
			],
			12,
			4,
		);
	return engrave(sketch, [
		"....yy....",
		"...yzzy...",
		"..yyyyyy..",
		"..yzYYzy..",
		"yyyyyyyyyy",
		"yzYzzzzYzy",
	]);
}

/** The statue of Pachamama. */
export const PACHAMAMA = statueOf(carvePachamama());
