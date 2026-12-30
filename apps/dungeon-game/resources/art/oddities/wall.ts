/**
 * The details drawn on the far wall of a room: a door in chalk, a window with a sunny morning, a line of washing and
 * the heights of somebody who grew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";
import { outline } from "../town/props";

/** The colors of what is on the wall. */
export const WALL_COLORS: Palette = {
	0: "#14101c",
	_: "#0a081877",
	c: "#fbfbff",
	C: "#e6e8fab8",
	d: "#c8ccec58",
	o: "#f0a850e8",
	O: "#d8803ca0",
	w: "#a8744a",
	W: "#744a34",
	h: "#cf9a64",
	s: "#7cc8f4",
	S: "#a8e0fc",
	n: "#fff4a0",
	N: "#ffd850",
	m: "#ffffff",
	g: "#6cc458",
	G: "#48983f",
	r: "#d84848",
	R: "#a02c3c",
	k: "#ffb0a8",
	V: "#d0747c",
	b: "#4c7cd0",
	B: "#30509c",
	e: "#f4ecdc",
	E: "#c4b8ac",
	y: "#e8b83c",
	Y: "#b0801f",
	p: "#b8a88c",
	P: "#7c6c5c",
};

/** A line by hand, two pixels thick, with gaps where the wall is rough; a long one shakes a little. */
function scrawl(
	sketch: Sketch,
	[fromX, fromY, toX, toY]: readonly [number, number, number, number],
	{ keys, salt }: { keys: readonly [string, string]; salt: number },
): void {
	let steps = Math.ceil(Math.hypot(toX - fromX, toY - fromY));
	for (let step = 0; step <= steps; step++) {
		let share = steps === 0 ? 0 : step / steps;
		let shake = steps > 20 && grain(step >> 4, salt, 401) < 0.4 ? 1 : 0;
		let isFlat = Math.abs(toX - fromX) > Math.abs(toY - fromY);
		let x = Math.round(fromX + (toX - fromX) * share) + (isFlat ? 0 : shake);
		let y = Math.round(fromY + (toY - fromY) * share) + (isFlat ? shake : 0);
		if (grain(step, salt, 402) < 0.05) continue;
		sketch.fill(x, y, 1, 1, keys[0]);
		if (grain(step, salt, 403) < 0.7) {
			sketch.fill(x + (isFlat ? 0 : 1), y + (isFlat ? 1 : 0), 1, 1, keys[1]);
		}
	}
}

/** A ring by hand. */
function loop(sketch: Sketch, [cx, cy, radius]: readonly [number, number, number], key: string) {
	sketch.each((x, y) => (Math.abs(Math.hypot(x - cx, y - cy) - radius) < 0.6 ? key : null));
}

/** A flower in a pot, in chalk. */
const CHALK_FLOWER: Grid = [
	"...cc...",
	".cc..cc.",
	".c.cc.c.",
	".cc..cc.",
	"...cc...",
	"...c....",
	"...c.cc.",
	"...cc...",
	".cc.c...",
	"...c....",
	"cccccccc",
	"cc....cc",
	".c....c.",
	".c....c.",
	".c....c.",
	".cccccc.",
];

/** A door in chalk with its panels, its knob and a flower in a pot, and on the floor what was left of the chalk. */
export function drawChalkDoor(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => {
		let isInside = x > 19 && x < 45 && y > 14 && y < 62;
		return isInside && grain(x + y, (x - y) >> 2, 404) < 0.13 ? "d" : null;
	});
	let keys = ["c", "C"] as const;
	let lines: (readonly [number, number, number, number])[] = [
		[17, 62, 18, 11],
		[18, 11, 46, 12],
		[46, 12, 46, 62],
		[23, 18, 41, 18],
		[41, 18, 41, 33],
		[41, 33, 23, 33],
		[23, 33, 23, 18],
		[23, 40, 41, 40],
		[41, 40, 41, 56],
		[41, 56, 23, 56],
		[23, 56, 23, 40],
	];
	for (let [salt, line] of lines.entries()) scrawl(sketch, line, { keys, salt });
	loop(sketch, [37, 37, 1.6], "c");
	sketch.stamp(CHALK_FLOWER, 51, 42);
	sketch.fill(50, 71, 7, 3, "e").fill(50, 74, 7, 1, "E").fill(49, 75, 9, 1, "_");
	return sketch.each((x, y) => {
		if (y < 67 || Math.hypot((x - 44) / 14, (y - 73) / 5) > 1) return null;
		return grain(x, y, 405) < 0.16 && sketch.grid()[y]![x] === "." ? "C" : null;
	});
}

/** What is seen through the window: a hill with a house on it, a cloud and the sun. */
function morningAt(x: number, y: number): string {
	if (Math.hypot(x - 41, y - 18) < 4.4) return Math.hypot(x - 40, y - 17) < 3 ? "n" : "N";
	let cloud = Math.min(
		Math.hypot(x - 23, (y - 21) * 1.5),
		Math.hypot(x - 28, (y - 19) * 1.3),
		Math.hypot(x - 32, (y - 21) * 1.6),
	);
	if (cloud < 3.8) return "m";
	if (x > 35 && x < 41 && y > 32 && y < 37) return x === 38 && y > 34 ? "W" : "e";
	if (y > 28 && y <= 32 && Math.abs(x - 38) < y - 28) return "r";
	let hill = 36 - Math.sin((x - 12) / 11) * 3;
	if (y > hill + 5) return "G";
	if (y > hill) return grain(x >> 1, y >> 1, 411) < 0.16 ? "n" : "g";
	return y > 25 ? "S" : "s";
}

/** A window with red curtains and a pot on its sill. */
export function drawWindow(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		if (x < 11 || x > 52 || y < 8 || y > 47) return null;
		if (x < 15 || x > 48 || y < 12 || y > 43) return x < 13 || y < 10 ? "h" : "w";
		if (Math.abs(x - 31.5) < 1.5 || Math.abs(y - 27.5) < 1) return x === 30 ? "h" : "w";
		return morningAt(x, y);
	});
	sketch.each((x, y) => {
		if (y < 10 || y > 41) return null;
		let from = Math.min(x - 14, 49 - x);
		let width = y < 33 ? 11 - (y - 10) * 0.32 : 4 + (y - 33) * 0.35;
		if (from < 0 || from > width) return null;
		if (y === 33 || y === 34) return "y";
		if (from > width - 1) return "R";
		if ((x >> 1) % 3 === 0 && (y >> 1) % 3 === 0) return "k";
		return (x >> 1) % 3 === 0 ? "R" : "r";
	});
	sketch.fill(12, 7, 40, 2, "Y").fill(10, 6, 3, 4, "y").fill(51, 6, 3, 4, "y");
	sketch.fill(8, 47, 48, 3, "h").fill(8, 50, 48, 2, "W");
	sketch.fill(20, 41, 7, 6, "W").fill(20, 41, 5, 6, "w").fill(19, 40, 9, 2, "h");
	sketch.stamp([".g.r.g.", "gr.g.rg", ".gggGg.", "..gGg.."], 20, 36);
	outline(sketch);
	return sketch.each((x, y) => (y > 52 && y < 56 && x > 10 && x < 54 ? "_" : null));
}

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
export function drawWashing(): Sketch {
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
	return sketch;
}

/** Somebody made of sticks who is so many pixels tall, by the column of their middle. */
function stickFigure(sketch: Sketch, column: number, tall: number): void {
	let keys = ["o", "O"] as const;
	let foot = 60;
	let head = Math.min(3.4, 1.4 + tall / 16);
	let neck = Math.round(foot - tall + head * 2);
	let hip = Math.round(foot - tall * 0.42);
	let half = Math.max(2, Math.round(tall / 12));
	loop(sketch, [column, neck - head, head], "o");
	scrawl(sketch, [column, neck, column, hip], { keys, salt: tall });
	scrawl(sketch, [column, hip, column - half, foot], { keys, salt: tall + 1 });
	scrawl(sketch, [column, hip, column + half, foot], { keys, salt: tall + 2 });
	let arm = Math.round(neck + (hip - neck) * 0.3);
	scrawl(sketch, [column - half - 1, arm + 2, column + half + 1, arm], { keys, salt: tall + 3 });
}

/** The same one drawn each year beside a mark for how tall they were, until the last, at the top of the wall. */
export function drawHeights(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let [index, tall] of [13, 16, 19, 22].entries()) {
		stickFigure(sketch, 7 + index * 10, tall);
		sketch.fill(3 + index * 10, 58 - tall, 8, 1, "O");
	}
	stickFigure(sketch, 52, 52);
	return sketch.fill(45, 5, 14, 1, "O");
}
