/**
 * The shelf of the first home, which fills with the books somebody finds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../tileset";

import { Sketch } from "../sketch";
import { familyOf } from "../tileset";

import type { Fullness } from "./fullness";

import { FULLNESS } from "./fullness";
import { BOTTLE } from "./shelf/bottle";
import { SHELF_COLORS } from "./shelf/colors";
import { SCROLL } from "./shelf/scroll";

/** A book on a shelf: its color, how wide it is, how far under the shelf above it starts and how full the shelf is when it comes. */
type Book = readonly [
	color: "r" | "b" | "g" | "y" | "p",
	width: number,
	short: number,
	from: Fullness,
];

/** Stands the books already there in a row, each in its place, with its lit edge, its shaded one and the bands of its spine. */
function drawBooks(
	sketch: Sketch,
	left: number,
	top: number,
	fullness: Fullness,
	books: ReadonlyArray<Book>,
): void {
	let x = left;
	for (let [color, width, short, from] of books) {
		if (fullness < from) {
			x += width;
			continue;
		}
		let dark = color.toUpperCase();
		let height = 10 - short;
		sketch.fill(x, top + short, width, height, color);
		sketch.fill(x + width - 1, top + short, 1, height, dark).fill(x, top + short, width, 1, "w");
		sketch.fill(x, top + short + 2, width, 1, dark).fill(x, top + 8, width, 1, dark);
		x += width;
	}
}

/** The shelf, with a flask and as many books as it is full of. */
function drawShelf(fullness: Fullness): Sketch {
	let sketch = new Sketch(42, 32)
		.fill(0, 0, 32, 42, "o")
		.fill(1, 1, 30, 40, "K")
		.fill(1, 1, 30, 3, "k")
		.fill(1, 1, 30, 1, "h")
		.fill(1, 1, 1, 40, "h")
		.fill(30, 2, 1, 39, "D");
	for (let top of [6, 18, 30]) {
		sketch.fill(3, top - 1, 26, 11, "X").fill(3, top - 1, 26, 1, "o");
		sketch.fill(1, top + 10, 30, 1, "h").fill(1, top + 11, 30, 1, "K");
	}
	drawBooks(sketch, 3, 6, fullness, [
		["r", 4, 1, 1],
		["b", 3, 0, 1],
		["b", 3, 2, 2],
		["g", 4, 1, 3],
		["y", 2, 3, 4],
	]);
	drawBooks(sketch, 21, 6, fullness, [
		["p", 3, 0, 4],
		["r", 3, 1, 3],
		["b", 2, 2, 2],
	]);
	drawBooks(sketch, 3, 18, fullness, [
		["y", 3, 1, 1],
		["g", 3, 0, 2],
		["p", 4, 2, 3],
	]);
	drawBooks(sketch, 24, 18, fullness, [
		["b", 2, 0, 4],
		["r", 3, 1, 3],
	]);
	sketch.stamp(BOTTLE, 15, 20);
	drawBooks(sketch, 5, 30, fullness, [
		["b", 3, 0, 2],
		["r", 3, 1, 3],
		["r", 2, 1, 4],
		["y", 4, 2, 4],
	]);
	if (fullness > 1) sketch.stamp(SCROLL, 19, 37);
	if (fullness > 2) sketch.stamp([".rrrrrrr.", "rwwwwwwwR"], 19, 35);
	return sketch;
}

/** The shelf at each fullness, from empty to full. */
export const SHELVES: Family = familyOf(
	Object.fromEntries(FULLNESS.map((fullness) => [fullness, drawShelf(fullness)])),
	SHELF_COLORS,
);
