/**
 * The washing somebody left to dry under the ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { outline } from "../../town/shapes";

import { WALL_COLORS } from "./colors";

/** What hangs from the line, by the column of its upper left corner. */
const WASHING: ReadonlyArray<readonly [x: number, y: number, piece: Grid]> = [
	[
		13,
		17,
		[
			"kkkkkk",
			"VVVVVV",
			"kkkkkV",
			"kkkkkV",
			"kkkkkV",
			"kkkkkV",
			".kkkkkk.",
			".kkkkkkkk",
			"..kkkkkkk",
			"...VVVVV.",
		],
	],
	[
		26,
		17,
		[
			"eeeeee",
			"bbbbbB",
			"eeeeeE",
			"bbbbbB",
			"eeeeeE",
			"bbbbbB",
			".eeeeeE.",
			".bbbbbbbB",
			"..eeeeeeE",
			"...BBBBB.",
		],
	],
	[
		38,
		17,
		[
			"yyyyyy",
			"YYYYYY",
			"gggggG",
			"ggggggg.",
			"gggggGgg",
			"gggggGgG",
			"gggggG",
			".gggG.",
			"..GG..",
		],
	],
];

/** The sock that somebody very large left to dry, of plain wool with its heel and its toe mended in blue. */
function giantSockAt(x: number, y: number): string | null {
	let isLeg = x >= 52 && x < 70 && y >= 17 && y < 44;
	let isFoot = Math.hypot((x - 69) / 17, (y - 45) / 9.4) < 1 && y > 35;
	if (!isLeg && !isFoot) return null;
	if (y < 23) return x % 3 === 0 ? "Y" : "y";
	if (Math.hypot(x - 84, y - 46) < 7) return y > 49 ? "B" : "b";
	if (Math.hypot(x - 53, y - 47) < 8) return y > 49 ? "B" : "b";
	let isStitch = x % 4 === 1 && (y + (x >> 2)) % 4 < 2;
	return y > 50 || (isLeg && x > 66 && y < 38) || isStitch ? "Y" : "y";
}

/** A rope from peg to peg with small clothes on it, and one sock that is not small. */
export function drawWashing(): Bitmap {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	for (let [x, y, piece] of WASHING) sketch.stamp(piece, x, y);
	sketch.each((x, y) => giantSockAt(x, y));
	outline(sketch);
	sketch.each((x, y) => {
		if (x < 5 || x > 90) return null;
		let rope = 11 + Math.sin(((x - 5) / 85) * Math.PI) * 6;
		let far = y - Math.round(rope);
		if (far === 0) return "p";
		return far === 1 ? "P" : null;
	});
	for (let x of [15, 28, 40, 55, 65]) sketch.fill(x, 14, 2, 6, "h").fill(x + 1, 14, 1, 6, "W");
	for (let x of [3, 90]) sketch.fill(x, 8, 4, 6, "P").fill(x, 8, 3, 3, "p");
	return drawn(sketch, WALL_COLORS);
}
