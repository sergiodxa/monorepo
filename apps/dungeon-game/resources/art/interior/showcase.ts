/**
 * The showcase of the Collection: a case of glass and dark wood with golden edges, narrow for the small homes and
 * wide for the others, whose shelves fill up as pieces are kept in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fullness } from "../home";
import type { Drawing } from "../item";
import type { Palette } from "../sprite";

import { FULLNESS } from "../home";
import { Sketch } from "../sketch";

/** The wood, the gold, the velvet behind the glass and what stands before it. */
const COLORS: Palette = {
	o: "#1e1624",
	h: "#a8644c",
	k: "#7c4038",
	K: "#5c2c30",
	D: "#401e28",
	Y: "#ffe9a0",
	y: "#e8b840",
	z: "#a87428",
	v: "#3c3c78",
	V: "#2c2c5c",
	U: "#20204a",
	l: "#6c78b4",
	w: "#ffffff",
	s: "#c8d4e4",
	S: "#8494b0",
	r: "#e0584c",
	R: "#983040",
	c: "#8cecf0",
	C: "#3a9cc0",
	p: "#c890e8",
	P: "#7c4ca4",
};

/** What can be on show, each standing on the last row of its grid. */
const PIECES = {
	crown: ["y..Y..y", "yy.Y.yy", "yYyryyz", "yYYyyzz", ".zzzzz."],
	sword: [
		"...w...",
		"...ws..",
		"...ws..",
		"...ws..",
		"...ws..",
		"...ws..",
		".zyyyz.",
		"...K...",
		"...y...",
	],
	shield: ["rrryrrR", "rwryrRR", "rrryrRR", "yyyYyyz", "rrryrRR", ".rryRR.", "..ryR..", "...z..."],
	helm: ["..sss..", ".swssS.", ".wssSS.", ".ssSSS.", ".yyyyz.", ".sU.US.", ".sU.US."],
	amulet: [".y...y.", ".y...y.", "..y.y..", "..yyy..", "..ccC..", "..cCC..", "...C..."],
	armor: ["s.....S", "sswsSSS", ".wssSS.", ".wssSS.", ".yyyzz.", ".ssSSS.", "ssS.SSS"],
	staff: [
		"..ppP..",
		"..pPP..",
		"...y...",
		"...h...",
		"...h...",
		"...h...",
		"...h...",
		"...h...",
		"..zzz..",
	],
	boots: [".s..s..", ".s..s..", ".sS.sS.", ".ssSssS", ".zzzzzz"],
} as const satisfies Record<string, ReadonlyArray<string>>;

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
		if (fullness >= from) sketch.stamp(PIECES[piece], x, foot - PIECES[piece].length);
	}
}

/** The light on a pane, two thin lines that go down to the left. */
function shine(sketch: Sketch, right: number, top: number, length: number): void {
	for (let step = 0; step < length; step++) {
		sketch.fill(right - (step >> 1), top + step, 1, 1, "l");
		if (step > 2 && step < length - 2) sketch.fill(right + 3 - (step >> 1), top + step, 1, 1, "l");
	}
}

/** The narrow case, one tile wide. */
function drawNarrow(fullness: Fullness): Sketch {
	let sketch = new Sketch(42, 32)
		.fill(0, 1, 32, 41, "o")
		.fill(2, 0, 28, 1, "o")
		.fill(1, 2, 30, 39, "k")
		.fill(1, 2, 1, 39, "h")
		.fill(30, 2, 1, 39, "D")
		.fill(2, 1, 28, 1, "Y")
		.fill(1, 2, 30, 2, "y")
		.fill(1, 3, 30, 1, "z");
	drawPane(sketch, 5, 7, 22, 26, [19]);
	shine(sketch, 24, 9, 9);
	shine(sketch, 12, 22, 9);
	fill(sketch, fullness, [
		["crown", 7, 19, 1],
		["sword", 18, 19, 2],
		["shield", 7, 33, 3],
		["helm", 18, 33, 4],
	]);
	return sketch
		.fill(1, 35, 30, 1, "h")
		.fill(1, 36, 30, 5, "K")
		.fill(1, 40, 30, 1, "D")
		.fill(14, 37, 4, 2, "y")
		.fill(14, 38, 4, 1, "z");
}

/** The wide case, two tiles wide and three high, with a door for each side. */
function drawWide(fullness: Fullness): Sketch {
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

/** The case of each width at each fullness, from empty to full, by the name of its piece on the sheet. */
export const SHOWCASES: ReadonlyArray<readonly [name: string, drawing: Drawing]> = FULLNESS.flatMap(
	(fullness) => [
		[`showcase-small-${fullness}`, { grid: drawNarrow(fullness).grid(), palette: COLORS }] as const,
		[`showcase-${fullness}`, { grid: drawWide(fullness).grid(), palette: COLORS }] as const,
	],
);
