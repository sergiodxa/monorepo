/**
 * The showcase of the Collection: a wide case of glass and dark wood with golden edges, whose shelves fill up as pieces are kept in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Fullness } from "../home";
import type { Family } from "../tileset";

import { FULLNESS } from "../home";
import { Sketch } from "../sketch";
import { familyOf } from "../tileset";

import { AMULET } from "./showcase/amulet";
import { ARMOR } from "./showcase/armor";
import { BOOTS } from "./showcase/boots";
import { SHOWCASE_COLORS } from "./showcase/colors";
import { CROWN } from "./showcase/crown";
import { HELM } from "./showcase/helm";
import { SHIELD } from "./showcase/shield";
import { STAFF } from "./showcase/staff";
import { SWORD } from "./showcase/sword";

/** What can be on show, each standing on the last row of its grid. */
const PIECES = {
	crown: CROWN,
	sword: SWORD,
	shield: SHIELD,
	helm: HELM,
	amulet: AMULET,
	armor: ARMOR,
	staff: STAFF,
	boots: BOOTS,
} as const satisfies Record<string, Bitmap>;

/** A piece on show: its left edge, the row it stands on, and how full the case is when it comes. */
type Shown = readonly [piece: keyof typeof PIECES, x: number, foot: number, from: Fullness];

/** Fills a rectangle with the velvet, darker under the shelf over it, and lays its panes' edge around it. */
function drawPane(
	sketch: Sketch,
	left: number,
	top: number,
	width: number,
	height: number,
	boards: ReadonlyArray<number>,
): void {
	sketch
		.fill(left - 1, top - 1, width + 2, height + 2, "z")
		.fill(left - 1, top - 1, width + 2, 1, "y");
	sketch.fill(left, top, width, height, "V").fill(left, top, width, 2, "U");
	for (let board of boards) {
		sketch.fill(left, board, width, 1, "l").fill(left, board + 1, width, 2, "U");
	}
	for (let spot = left + 2; spot < left + width; spot += 5) {
		for (let row = top + 4; row < top + height - 1; row += 5) {
			if (!boards.some((board) => row >= board && row < board + 3))
				sketch.fill(spot, row, 1, 1, "v");
		}
	}
}

/** Stands the pieces already there on their shelves. */
function fill(sketch: Sketch, fullness: Fullness, shown: ReadonlyArray<Shown>): void {
	for (let [piece, x, foot, from] of shown) {
		if (fullness >= from) sketch.stamp(PIECES[piece], x, foot - PIECES[piece].height);
	}
}

/** The light on a pane, two thin lines that go down to the left. */
function shine(sketch: Sketch, right: number, top: number, length: number): void {
	for (let step = 0; step < length; step++) {
		sketch.fill(right - (step >> 1), top + step, 1, 1, "l");
		if (step > 2 && step < length - 2) sketch.fill(right + 3 - (step >> 1), top + step, 1, 1, "l");
	}
}

/** The case, two tiles wide and three high, with a door for each side. */
function drawShowcase(fullness: Fullness): Sketch {
	let sketch = new Sketch(96, 64)
		.fill(20, 2, 24, 5, "o")
		.fill(21, 3, 22, 3, "y")
		.fill(21, 3, 22, 1, "Y")
		.fill(30, 0, 4, 5, "o")
		.fill(31, 1, 2, 3, "r")
		.fill(0, 5, 64, 90, "o")
		.fill(1, 6, 62, 4, "y")
		.fill(1, 6, 62, 1, "Y")
		.fill(1, 9, 62, 1, "z")
		.fill(1, 10, 62, 84, "k")
		.fill(1, 10, 1, 84, "h")
		.fill(62, 10, 1, 84, "D");
	for (let left of [5, 34]) {
		drawPane(sketch, left, 14, 25, 62, [34, 55]);
		shine(sketch, left + 21, 17, 14);
		shine(sketch, left + 9, 58, 14);
	}
	fill(sketch, fullness, [
		["crown", 14, 34, 1],
		["sword", 43, 34, 1],
		["shield", 8, 55, 2],
		["amulet", 48, 55, 2],
		["helm", 37, 55, 3],
		["staff", 19, 55, 3],
		["armor", 8, 76, 3],
		["boots", 47, 76, 4],
		["amulet", 19, 76, 4],
		["shield", 37, 76, 4],
	]);
	sketch.fill(31, 11, 2, 67, "K").fill(29, 45, 2, 4, "Y").fill(33, 45, 2, 4, "y");
	sketch.fill(1, 78, 62, 1, "h").fill(1, 79, 62, 15, "K").fill(1, 92, 62, 2, "D");
	for (let left of [5, 34]) {
		sketch
			.fill(left, 81, 25, 9, "D")
			.fill(left + 1, 82, 23, 7, "k")
			.fill(left + 1, 82, 23, 1, "h");
		sketch.fill(left + 10, 85, 5, 2, "y").fill(left + 10, 86, 5, 1, "z");
	}
	return sketch;
}

/** The case at each fullness, from empty to full. */
export const SHOWCASES: Family = familyOf(
	Object.fromEntries(FULLNESS.map((fullness) => [fullness, drawShowcase(fullness)])),
	SHOWCASE_COLORS,
);
