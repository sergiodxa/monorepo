/**
 * What makes the character's room theirs: a window with the light of the city, the chest where crystals
 * are kept, a rug, a plant and the shelf, which fills up with grimoires. The room's tiles are solid under everything that stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Canvas } from "@sdxc/raster";

import type { Drawing } from "./item";
import type { Palette } from "./sprite";

import { WINDOWS } from "./daylight";
import { band, grain, Sketch } from "./sketch";
import { DETAIL, stamp } from "./sprite";

/** Wood and its outline, shared by the furniture. */
const WOOD = { o: "#28222c", h: "#d69a5c", k: "#b07840", K: "#8a5a34", D: "#64402a", X: "#3a2420" };

/** The sky over the city's roofs through one side of the window. */
function drawView(
	sketch: Sketch,
	left: number,
	clouds: readonly string[],
	roofs: readonly string[],
): void {
	sketch.fill(left, 4, 15, 22, "s").fill(left, 4, 15, 4, "S").fill(left, 14, 15, 5, "t");
	sketch.stamp(clouds, left, 6).stamp(roofs, left, 17);
	sketch.fill(left, 4, 15, 1, "Q").fill(left, 4, 1, 22, "Q");
	for (let step = 0; step < 6; step++) sketch.fill(left + 11 - step, 5 + step, 2, 1, "v");
}

/** The window, with the sky and the roofs of the city. */
function drawWindow(): Sketch {
	let sketch = new Sketch(30, 40)
		.fill(0, 0, 40, 30, "o")
		.fill(1, 1, 38, 25, "k")
		.fill(1, 1, 38, 1, "h")
		.fill(1, 1, 1, 25, "h")
		.fill(38, 2, 1, 24, "D")
		.fill(3, 3, 34, 24, "o");
	drawView(
		sketch,
		4,
		["...............", "......www......", "....wwwwww.....", "..wwwwwwwww....", "...ccccccc....."],
		[
			"....y..........",
			"....R.....y....",
			"...rrR...rRR...",
			"..rrrRR.rrRRR..",
			".rrrrRRRrrrRRR.",
			"pppyppRpppyppRP",
			"pppppPPppppPPPP",
			"pypppPPpyppPPPP",
			"pppppPPppppPPPP",
		],
	);
	drawView(
		sketch,
		21,
		["..........ww...", ".........wwwww.", "..ww....wwwwwww", ".wwwww....ccccc", "..ccc.........."],
		[
			"...........y...",
			"...........R...",
			"....R.....rrR..",
			"...rrR...rrrRR.",
			"..rrrRR.rrrrRRR",
			".rrrrRRRppyppPP",
			"ppyppPPPpppppPP",
			"pppppPPPpyppyPP",
			"ppyppPPPpppppPP",
		],
	);
	sketch
		.fill(19, 3, 2, 24, "k")
		.fill(19, 3, 1, 24, "h")
		.fill(3, 13, 34, 1, "h")
		.fill(3, 14, 34, 1, "K");
	sketch.fill(18, 4, 1, 22, "o").fill(21, 4, 1, 9, "o").fill(21, 15, 1, 11, "o");
	return sketch
		.fill(0, 26, 40, 1, "h")
		.fill(0, 27, 40, 2, "K")
		.fill(0, 27, 1, 2, "o")
		.fill(39, 26, 1, 3, "o")
		.fill(0, 29, 40, 1, "o");
}

/** The window. */
export const WINDOW: Drawing = {
	grid: drawWindow().grid(),
	palette: {
		...WOOD,
		S: "#74bce8",
		s: "#8ed0f2",
		t: "#b8e4f4",
		Q: "#4f86b4",
		v: "#c4ecfa",
		w: "#ffffff",
		c: "#d2e6f4",
		y: "#ffe08a",
		r: "#d8745a",
		R: "#a84c40",
		p: "#c8a88c",
		P: "#94765f",
	},
};

/** How full a bookcase can look, from empty to full. */
export const FULLNESS = [0, 1, 2, 3, 4] as const;

/** One of the looks of a bookcase. */
export type Fullness = (typeof FULLNESS)[number];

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
	sketch.stamp(
		["..oo..", "..Ww..", "..Ww..", ".Wccw.", "WcqqCw", "WqqqCw", "WqqCCw", ".wwww."],
		15,
		20,
	);
	drawBooks(sketch, 5, 30, fullness, [
		["b", 3, 0, 2],
		["r", 3, 1, 3],
		["r", 2, 1, 4],
		["y", 4, 2, 4],
	]);
	if (fullness > 1) sketch.stamp([".gggggggg", "gwwwwwwwG", "ggggggggG"], 19, 37);
	if (fullness > 2) sketch.stamp([".rrrrrrr.", "rwwwwwwwR"], 19, 35);
	return sketch;
}

/** The colors of the shelf and its books. */
const SHELF_COLORS: Palette = {
	...WOOD,
	r: "#cc5442",
	R: "#8c3034",
	b: "#4f7cc8",
	B: "#34508c",
	g: "#5a9c58",
	G: "#386a40",
	y: "#e4b850",
	Y: "#a87a30",
	p: "#9a68b0",
	P: "#664080",
	w: "#f2e6cc",
	W: "#ffffff",
	c: "#c8e8f4",
	q: "#6ad0e8",
	C: "#3a90c0",
};

/** The shelf at each fullness, from empty to full. */
export const SHELVES: ReadonlyArray<Drawing> = FULLNESS.map((fullness) => ({
	grid: drawShelf(fullness).grid(),
	palette: SHELF_COLORS,
}));

/** Where the upper left corner of the shelf is in the first room, in units of the game. */
export const SHELF_CORNER = { x: 223, y: 74 } as const;

/** Where the upper left corner of the showcase is in the first room, under its window. */
export const SHOWCASE_CORNER = { x: 117, y: 74 } as const;

/** The chest where crystals are kept: a rounded lid of boards held by golden bands. */
function drawChest(): Sketch {
	let sketch = new Sketch(28, 36)
		.fill(3, 0, 30, 1, "o")
		.fill(1, 1, 34, 27, "o")
		.fill(0, 3, 36, 25, "o")
		.fill(3, 1, 30, 1, "h")
		.fill(1, 2, 34, 9, "k");
	for (let y = 3; y < 11; y++) {
		let key = band(
			y,
			[
				[4, "h"],
				[7, "k"],
				[10, "K"],
			],
			"D",
		);
		sketch.fill(1, y, 34, 1, key);
	}
	sketch.fill(1, 6, 34, 1, "D").fill(1, 13, 34, 13, "k").fill(1, 13, 34, 1, "h");
	sketch
		.fill(1, 17, 34, 1, "D")
		.fill(1, 18, 34, 1, "h")
		.fill(1, 22, 34, 1, "D")
		.fill(1, 23, 34, 1, "k");
	sketch.each((x, y) => {
		let isWood = x > 0 && x < 35 && y > 13 && y < 26 && y !== 17 && y !== 22;
		return isWood && grain(x >> 2, y, 4) < 0.24 ? "K" : null;
	});
	for (let left of [4, 28]) {
		sketch
			.fill(left - 1, 1, 6, 26, "X")
			.fill(left, 1, 4, 25, "y")
			.fill(left, 1, 1, 25, "Y");
		sketch.fill(left + 3, 1, 1, 25, "z");
		for (let y of [4, 9, 15, 23]) sketch.stamp(["Yz"], left + 1, y);
	}
	sketch
		.fill(1, 11, 34, 2, "o")
		.fill(1, 11, 34, 1, "y")
		.fill(1, 25, 34, 1, "y")
		.fill(1, 26, 34, 1, "z");
	return sketch.stamp(
		[
			"oooooooo",
			"oYYyyyzo",
			"oYyyyyzo",
			"oyyooyzo",
			"oyyooyzo",
			"oyyyoyzo",
			"oyzzzzzo",
			".oooooo.",
		],
		14,
		9,
	);
}

/** The chest. */
export const CHEST: Drawing = {
	grid: drawChest().grid(),
	palette: { ...WOOD, Y: "#ffe9a0", y: "#e8b840", z: "#a87428" },
};

/** The leaves of the plant, from the ones behind to the ones in front: center, half sizes and tone. */
const LEAVES: ReadonlyArray<readonly [x: number, y: number, rx: number, ry: number]> = [
	[8, 7, 5, 5],
	[19, 6, 5.5, 5],
	[14, 5, 4.5, 4.5],
	[5, 12, 4.5, 4],
	[23, 12, 4.5, 4.5],
	[10, 12, 5, 4.5],
	[18, 12, 5, 4.5],
	[14, 15, 6, 3.6],
];

/** The plant in the corner: round leaves over a clay pot. */
function drawPlant(): Sketch {
	let sketch = new Sketch(30, 28);
	let reach = (x: number, y: number, [cx, cy, rx, ry]: (typeof LEAVES)[number]) =>
		((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
	sketch.each((x, y) => (LEAVES.some((leaf) => reach(x, y, leaf) < 1.5) ? "o" : null));
	for (let leaf of LEAVES) {
		sketch.each((x, y) => {
			let far = reach(x, y, leaf);
			if (far > 1) return null;
			let light = (x - leaf[0]) / leaf[2] + (y - leaf[1]) / leaf[3];
			if (far > 0.78 && light > 0) return "F";
			if (light < -0.75) return "l";
			if (light > 0.55 || grain(x, y, 6) < 0.08) return "G";
			return grain(x, y, 7) > 0.92 ? "l" : "g";
		});
	}
	sketch
		.fill(5, 18, 18, 5, "o")
		.fill(6, 19, 16, 3, "r")
		.fill(6, 19, 16, 1, "R")
		.fill(18, 20, 4, 2, "q");
	for (let y = 23; y < 30; y++) {
		let inset = 7 + Math.floor((y - 22) / 3);
		sketch.fill(inset, y, 28 - inset * 2, 1, "o");
		if (y === 29) continue;
		sketch.fill(inset + 1, y, 26 - inset * 2, 1, y === 23 ? "q" : "r");
		sketch.fill(inset + 1, y, 2, 1, "R").fill(24 - inset, y, 3, 1, "q");
	}
	return sketch;
}

/** The plant. */
export const PLANT: Drawing = {
	grid: drawPlant().grid(),
	palette: {
		o: "#28222c",
		l: "#a4dc6c",
		g: "#62b04e",
		G: "#3f8a44",
		F: "#2a6238",
		R: "#eca070",
		r: "#cc7448",
		q: "#904a34",
	},
};

/** The rug: a border of diamonds around a field with a star, and a fringe at both ends. */
function drawRug(): Sketch {
	let [width, height] = [120, 68];
	return new Sketch(height, width).each((x, y) => {
		let left = x - 4;
		if (left < 0 || left > 111) {
			let isThread = y % 4 === 1 || y % 4 === 2;
			if (!isThread || y < 2 || y > 65) return null;
			return y % 4 === 1 ? "w" : "W";
		}
		let inset = Math.min(left, 111 - left, y, height - 1 - y);
		if (inset === 0) return "o";
		if (inset < 3) return "D";
		if (inset < 5) return inset === 3 ? "Y" : "y";
		if (inset < 13) {
			let along = inset === Math.min(y, height - 1 - y) ? left : y;
			let away = Math.abs((along % 12) - 5.5) + Math.abs(inset - 8.5);
			if (away < 2) return "y";
			if (away < 4) return "D";
			return grain(x, y, 2) < 0.1 ? "R" : "r";
		}
		if (inset < 15) return inset === 13 ? "y" : "z";
		let [across, down] = [Math.abs(left - 55.5), Math.abs(y - 33.5)];
		let star = across / 2 + down;
		if (star < 4) return "Y";
		if (star < 7) return "D";
		if (star < 9) return "y";
		if (star < 15) return (x + y) % 6 === 0 ? "l" : "c";
		return y % 3 === 0 && grain(x >> 1, y, 3) < 0.4 ? "r" : "R";
	});
}

/** The rug in the middle of the room. */
export const RUG: Drawing = {
	grid: drawRug().grid(),
	palette: {
		o: "#3a1828",
		D: "#782838",
		R: "#9a3440",
		r: "#b0444a",
		c: "#c85848",
		l: "#e88c68",
		Y: "#ffe08a",
		y: "#e0b048",
		z: "#a87434",
		w: "#f4e6c0",
		W: "#c0aa80",
	} satisfies Palette,
};

/** Where each piece that never changes goes, by its upper left corner, in units of the game. */
const PIECES: ReadonlyArray<readonly [piece: Drawing, x: number, y: number]> = [
	[RUG, 122, 116],
	...WINDOWS.map(({ x, y }) => [WINDOW, x, y] as const),
	[CHEST, 194, 82],
	[PLANT, 81, 144],
];

/** Adds the furniture to a picture of the room, drawn at full detail. */
export function furnish(canvas: Canvas): void {
	for (let [{ grid, palette }, x, y] of PIECES)
		stamp(canvas, grid, palette, x * DETAIL, y * DETAIL);
}
