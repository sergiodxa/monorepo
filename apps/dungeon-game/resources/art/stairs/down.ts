/**
 * The stairs to the floor below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, band, grain } from "../sketch";
import { drawn } from "../tileset";

import { STONE } from "./stone";

/** The keys of each step going down, from the deepest: its edge, its top and its worn spots. */
const SINK = ["bba", "eeb", "gfe", "hgf", "jih"] as const;

/** An opening in the floor whose steps sink from its near edge into the dark. */
function drawSink(): Sketch {
	let sketch = new Sketch(64, 64).fill(0, 0, 64, 64, "o").fill(8, 8, 48, 56, "k");
	sketch.each((x, y) => {
		if (x < 8 || x > 55 || y < 8 || y > 21) return null;
		let course = Math.floor((y - 8) / 6);
		let isJoint = (y - 8) % 6 === 5 || (x + course * 8) % 16 === 15;
		return isJoint ? "k" : (["g", "e", "a"][course] ?? "k");
	});
	SINK.forEach(([edge, top, spot], step) => {
		let y = 24 + step * 8;
		sketch.fill(8, y, 48, 8, top!).fill(8, y, 48, 2, step === 0 ? "k" : "a");
		sketch.fill(8, y + 6, 48, 1, edge!).fill(8, y + 7, 48, 1, "k");
		sketch.each((x, row) => {
			let isTop = x > 7 && x < 56 && row > y + 1 && row < y + 6;
			return isTop && grain(x, row, step + 5) < 0.06 ? spot! : null;
		});
	});
	sketch.fill(8, 62, 48, 1, "l").fill(8, 63, 48, 1, "d");
	sketch.fill(8, 10, 3, 52, "k");
	for (let left of [1, 57]) {
		for (let y = 1; y < 63; y++) {
			let row = ["L", "M", "M", "M", "l", "d"].map((key) =>
				band(
					y % 14,
					[
						[1, "L"],
						[13, key],
					],
					"d",
				),
			);
			row.forEach((key, x) => sketch.fill(left + x, y, 1, 1, key));
		}
	}
	for (let x = 1; x < 63; x++) {
		let isJoint = x % 16 === 15;
		["L", "M", "M", "l", "d"].forEach((key, y) => sketch.fill(x, y + 1, 1, 1, isJoint ? "d" : key));
	}
	return sketch.fill(7, 6, 50, 2, "o").fill(7, 6, 1, 58, "o").fill(56, 6, 1, 58, "o");
}

/** The stairs to the floor below. */
export const STAIRS_DOWN: Bitmap = drawn(drawSink(), {
	...STONE,
	k: "#07050d",
	a: "#14101f",
	b: "#1f1a2f",
	e: "#2a253c",
	f: "#373250",
	g: "#443f60",
	h: "#4d4869",
	i: "#5d587c",
	j: "#7d78a0",
});
