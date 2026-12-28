/**
 * The inside of the church: pale stone under a blue roof, a bay with the rose window behind the statue in
 * the middle, colored glass that leaves its light on the floor, and candles. Like every room it is put
 * together from tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { DUNGEON_PALETTES } from "../tiles";
import { ground, outline } from "../town/props";

/** The colors of the walls and the floor: pale stone, with the edges of the blue roof over it. */
export const CHURCH_PALETTE: Palette = {
	...DUNGEON_PALETTES[0],
	0: "#2c2a40",
	a: "#c4bfc6",
	b: "#d6d1d4",
	c: "#b8b2bc",
	d: "#9b95a5",
	e: "#bfb9c2",
	f: "#e4dfdd",
	A: "#f3ecdf",
	B: "#e2dad2",
	C: "#cfc7c6",
	D: "#aba3ae",
	E: "#7f788d",
	G: "#d5cdca",
	H: "#aea6b0",
	I: "#8f889b",
	J: "#6b657c",
	T: "#9cc4ec",
	U: "#4f7cc0",
	V: "#2a4275",
	X: "#120e1c",
	Y: "#1a1526",
	Z: "#0d0a15",
};

/** Dressed pale stone in rows, with lit upper edges. */
function stoneAt(x: number, y: number, shade = 0): string {
	let row = Math.floor(y / 10);
	let along = (x + (row % 2) * 11) % 22;
	let tones = ["R", "U", "k", "l", "n", "o"];
	let tone = 2;
	if (y % 10 === 9 || along === 21) tone = 4;
	else if (y % 10 === 0 || along === 0) tone = 1;
	else if (grain(x >> 1, y >> 1, 311) < 0.06) tone = 3;
	return tones[Math.min(5, tone + shade)]!;
}

/** The glass of a window at a place: diamonds of red, gold and blue between lines of lead. */
function glassAt(x: number, y: number): string {
	if ((x + y) % 9 === 0 || (x - y + 72) % 9 === 0) return "8";
	let cell = grain(Math.floor((x + y) / 9), Math.floor((x - y + 72) / 9), 312);
	let isLit = (x + y) % 9 < 5;
	if (cell < 0.28) return isLit ? "1" : "2";
	if (cell < 0.5) return isLit ? "g" : "u";
	if (cell < 0.78) return isLit ? "α" : "β";
	return isLit ? "p" : "q";
}

/** How far a pixel is from the outline of an arch, in pixels: under zero inside of it. */
function archAt(x: number, y: number, middle: number, spring: number, half: number): number {
	return Math.hypot(x - middle, Math.min(0, y - spring)) - half;
}

/** A tall window of colored glass in its frame of stone, one tile wide and two high. */
function drawGlass(): Sketch {
	return new Sketch(TILE * 2, TILE).each((x, y) => {
		let far = archAt(x, y, 15.5, 16, 9);
		if (y > 57 || y < 1 || far > 4) return null;
		if (y > 51) {
			if (y === 57) return "0";
			return y === 52 ? "R" : band(y, [[55, "k"]], "m");
		}
		if (far > 3) return "0";
		if (far > 0.8) return x < 16 ? "R" : "l";
		return far > -0.4 ? "0" : glassAt(x, y);
	});
}

/** A niche at a pixel, or null past its frame: an arch of cut stones over blue with a few stars. */
function nicheAt(
	x: number,
	y: number,
	middle: number,
	spring: number,
	half: number,
): string | null {
	let far = archAt(x, y, middle, spring, half);
	if (far > 6) return null;
	if (far > 5) return "0";
	if (far > 0.6) {
		let turn = (Math.atan2(spring - y, x - middle) / Math.PI) * 11;
		let along = y < spring ? turn : (y - spring) / 9;
		if (((along % 1) + 1) % 1 < 0.1) return "m";
		if (far > 4) return x < middle ? "R" : "k";
		return far < 1.6 ? "m" : "k";
	}
	if (far > -0.6) return "0";
	if (far > -4 && (x < middle || y < spring)) return "ε";
	let isStar = grain(x >> 2, y >> 2, 313) < 0.05 && x % 4 === 1 && y % 4 === 1;
	if (isStar) return "u";
	return far > -9 && x < middle ? "ε" : "δ";
}

/** The niche behind a statue, two tiles by two. */
function drawNiche(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => nicheAt(x, y, 31.5, 29, 23));
}

/** How far a pixel is from the middle of the rose window, and the petal it falls in. */
function petalAt(x: number, y: number): { far: number; petal: number; edge: number } {
	let [across, down] = [x - 63.5, y - 38.5];
	let turn = ((Math.atan2(down, across) / Math.PI + 1) * 6 + 0.5) % 12;
	return {
		far: Math.hypot(across, down),
		petal: Math.floor(turn),
		edge: Math.abs((turn % 1) - 0.5),
	};
}

/** The rose window's stone and glass at a pixel, or null past its frame. */
function roseAt(x: number, y: number): string | null {
	let { edge, far, petal } = petalAt(x, y);
	if (far > 29) return null;
	if (far > 28) return "0";
	if (far > 25) return x + y < 102 ? "R" : "l";
	if (far > 24) return "0";
	if (far < 4) return far < 2.5 ? "g" : "u";
	if (far < 5.5) return "0";
	if (edge > 0.5 - 0.9 / far) return "8";
	let isEven = petal % 2 === 0;
	if (far > 16 && far < 17.2) return "8";
	if (far > 17) return isEven ? band(far, [[20, "α"]], "β") : band(far, [[20, "1"]], "2");
	return isEven ? band(far, [[11, "g"]], "u") : band(far, [[11, "p"]], "q");
}

/** Where the candles of the memorial stand, by their left side and their height, in pixels. */
export const MEMORIAL_CANDLES: ReadonlyArray<readonly [x: number, height: number]> = [
	[5, 8],
	[88, 8],
];

/** The row of pixels where the ledge of the memorial begins, on which its candles stand. */
export const MEMORIAL_LEDGE = 55;

/**
 * The memorial, three tiles wide and two high: a slab of dark stone in a gilded frame, with gilded names in
 * two columns, over a ledge with a candle at each end. Each name is a few marks at this size.
 */
function drawMemorial(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3)
		.fill(13, 1, 70, 54, "0")
		.fill(14, 2, 68, 52, "v")
		.fill(14, 2, 68, 1, "u")
		.fill(14, 2, 1, 52, "u")
		.fill(81, 3, 1, 51, "w")
		.fill(16, 4, 64, 50, "0")
		.fill(17, 5, 62, 49, "8")
		.fill(17, 5, 62, 1, "7")
		.fill(1, MEMORIAL_LEDGE - 1, 94, 9, "0")
		.fill(2, MEMORIAL_LEDGE, 92, 3, "R")
		.fill(2, MEMORIAL_LEDGE + 3, 92, 4, "l");
	sketch.each((x, y) => {
		let row = (y - 9) % 6;
		let line = Math.floor((y - 9) / 6);
		let column = x < 48 ? 0 : 1;
		let along = x - (column === 0 ? 22 : 51);
		let length = 12 + Math.floor(grain(line, column, 317) * 12);
		if (y < 9 || line > 6 || row > 1 || along < 0 || along >= length) return null;
		if (grain(along >> 1, line * 2 + column, 318) < 0.18) return null;
		return row === 0 ? "v" : "9";
	});
	for (let [x, height] of MEMORIAL_CANDLES) wax(sketch, x, MEMORIAL_LEDGE, height);
	return sketch;
}

/**
 * The bay over the altar in the middle, four tiles wide and three and a half high, which rises past the
 * wall as a gable under the blue roof to make room for the rose window.
 */
function drawBay(): Sketch {
	return new Sketch(112, TILE * 4).each((x, y) => {
		let across = Math.abs(x - 63.5);
		let roof = 2 + across * 0.42;
		if (y < roof || across > 62) return null;
		let under = y - roof;
		if (under < 1.2 || across > 61) return "0";
		if (under < 3) return "α";
		if (under < 6) return x < 64 ? "β" : "γ";
		if (under < 8) return "ε";
		if (across > 52 && y > 34) {
			if (across < 53) return "0";
			let isBand = y < 42 || y > 104;
			if (isBand) return y % 8 === 1 ? "l" : "R";
			return band(
				x < 64 ? x - 2 : x - 117,
				[
					[2, "R"],
					[6, "U"],
				],
				"k",
			);
		}
		return roseAt(x, y) ?? nicheAt(x, y, 63.5, 104, 32) ?? stoneAt(x, y);
	});
}

/** The step the statue of a home stands on, two tiles wide, with a candle at each side of it. */
function drawDais(): Sketch {
	let sketch = new Sketch(TILE, TILE * 2)
		.fill(0, 6, 64, 25, "0")
		.fill(1, 7, 62, 16, "k")
		.fill(1, 7, 62, 1, "R")
		.fill(1, 23, 62, 7, "l")
		.fill(1, 23, 62, 1, "R");
	sketch.each((x, y) =>
		y > 8 && y < 22 && x > 0 && x < 63 && grain(x >> 1, y, 314) < 0.05 ? "l" : null,
	);
	return sketch;
}

/**
 * The step of the church, four tiles wide: its top as deep as the ground it takes, its front, and on it the
 * pedestal that lifts the statue over the altar, with a gilded band.
 */
function drawGreatDais(): Sketch {
	return new Sketch(TILE * 3, TILE * 4)
		.fill(2, 6, 124, 69, "0")
		.fill(3, 7, 122, 57, "k")
		.fill(3, 7, 122, 1, "R")
		.fill(3, 7, 1, 57, "R")
		.fill(7, 11, 114, 49, "l")
		.fill(8, 12, 112, 47, "U")
		.fill(8, 12, 112, 1, "m")
		.each((x, y) => {
			if (x < 8 || x > 119 || y < 13 || y > 58) return null;
			if ((x + (y > 35 ? 14 : 0)) % 28 === 7 || y === 35) return "l";
			return grain(x >> 1, y >> 1, 314) < 0.05 ? "k" : null;
		})
		.fill(3, 64, 122, 10, "l")
		.fill(3, 64, 122, 1, "R")
		.fill(3, 72, 122, 2, "m")
		.each((x, y) => (y > 64 && y < 74 && x % 31 === 0 && x > 3 && x < 125 ? "n" : null))
		.fill(36, 12, 56, 11, "0")
		.fill(37, 13, 54, 9, "U")
		.fill(37, 13, 54, 1, "R")
		.fill(37, 20, 54, 2, "l")
		.fill(41, 22, 46, 28, "0")
		.fill(42, 23, 44, 26, "k")
		.fill(42, 23, 3, 26, "R")
		.fill(81, 23, 5, 26, "m")
		.fill(42, 25, 44, 1, "u")
		.fill(42, 26, 44, 2, "v")
		.fill(42, 28, 44, 1, "w")
		.fill(33, 49, 62, 10, "0")
		.fill(34, 50, 60, 8, "U")
		.fill(34, 50, 60, 1, "R")
		.fill(34, 56, 60, 2, "l");
}

/** A candle of wax by its foot. */
function wax(sketch: Sketch, x: number, foot: number, height: number): Sketch {
	return sketch
		.fill(x - 1, foot - height - 1, 5, height + 2, "0")
		.fill(x, foot - height, 3, height, "A")
		.fill(x, foot - height, 1, height, "g")
		.fill(x + 2, foot - height + 2, 1, height - 2, "C");
}

/** The candles on the step of a statue, by their left side, their foot and their height, in pixels. */
export const OFFERINGS: ReadonlyArray<readonly [x: number, foot: number, height: number]> = [
	[14, 51, 21],
	[8, 58, 14],
	[111, 51, 21],
	[117, 58, 14],
];

/** A candle that burns before the statue of a home, at one side of its two tiles. */
function drawOffering(x: number): Sketch {
	return wax(new Sketch(), x, 29, 11);
}

/** The candles that wait on both sides of a statue for whoever comes to it. */
function drawOfferings(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 4);
	for (let [x, foot, height] of OFFERINGS) wax(sketch, x, foot, height);
	return sketch;
}

/** A column of the nave, one tile wide and three high: a square foot, a ribbed shaft and a gilded head. */
function drawColumn(): Sketch {
	return new Sketch(TILE * 3, TILE).each((x, y) => {
		let across = Math.abs(x - 15.5);
		let block = (from: number, to: number, half: number) =>
			y >= from && y <= to && across < half + 1 ? { edge: across > half, from, to } : null;
		let slab = block(0, 7, 14.5) ?? block(80, 94, 14.5) ?? block(72, 80, 12.5);
		if (slab !== null) {
			if (slab.edge || y === slab.from || y === slab.to) return "0";
			if (y === slab.from + 1) return "R";
			return band(
				x,
				[
					[7, "U"],
					[20, "k"],
					[26, "l"],
				],
				"n",
			);
		}
		if (y < 8 || y > 71 || across > 11) return null;
		if (across > 10) return "0";
		if (y < 13)
			return y === 8 || y === 12
				? "w"
				: band(
						x,
						[
							[10, "u"],
							[20, "v"],
						],
						"w",
					);
		if (y < 16) return "m";
		if (Math.floor(x) % 5 === 0) return "m";
		return band(
			x,
			[
				[8, "R"],
				[14, "U"],
				[20, "k"],
				[24, "l"],
			],
			"n",
		);
	});
}

/**
 * The altar at the far end, four tiles wide and nearly three high: a stone table on two steps, under a white
 * cloth whose blue border hangs before it, with a row of candles and nobody carved over them.
 */
function drawFarAltar(): Sketch {
	let sketch = new Sketch(88, TILE * 4)
		.fill(0, 72, 128, 16, "0")
		.fill(1, 73, 126, 7, "k")
		.fill(1, 73, 126, 1, "R")
		.fill(1, 80, 126, 7, "l")
		.fill(1, 80, 126, 1, "R")
		.fill(8, 62, 112, 12, "0")
		.fill(9, 63, 110, 5, "U")
		.fill(9, 63, 110, 1, "R")
		.fill(9, 68, 110, 5, "l")
		.fill(18, 24, 92, 40, "0")
		.fill(19, 25, 90, 38, "l")
		.fill(19, 25, 3, 38, "k")
		.fill(106, 25, 3, 38, "n");
	sketch
		.fill(14, 18, 100, 16, "0")
		.fill(15, 19, 98, 14, "A")
		.fill(15, 19, 98, 1, "g")
		.fill(15, 32, 98, 1, "C");
	sketch.each((x, y) => {
		if (x < 28 || x > 99 || y < 33 || y > 60) return null;
		let hem = 57 + (Math.floor((x - 28) / 6) % 2 === 0 ? 2 : 0);
		if (y > hem) return null;
		if (x === 28 || x === 99 || y === hem) return "0";
		if (y > 47 && y < 55) {
			if (y === 48 || y === 54) return "u";
			let far = Math.abs(((x - 28) % 12) - 6) + Math.abs(y - 51);
			return far < 2.5 ? "g" : "β";
		}
		return (x - 28) % 12 < 2 ? "C" : "A";
	});
	for (let [x, height] of FAR_CANDLES) wax(sketch, x, 24, height);
	return sketch;
}

/** The candles on the altar at the far end, by the left side of each one and its height, in pixels. */
export const FAR_CANDLES: ReadonlyArray<readonly [x: number, height: number]> = [
	[22, 10],
	[34, 14],
	[46, 18],
	[79, 18],
	[91, 14],
	[103, 10],
];

/** A stand of brass with three candles, one tile wide and two high. */
function drawStand(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE)
		.fill(14, 24, 4, 32, "v")
		.fill(14, 24, 1, 32, "u")
		.fill(17, 24, 1, 32, "w")
		.fill(12, 38, 8, 4, "v")
		.fill(12, 38, 8, 1, "u")
		.fill(8, 56, 16, 4, "v")
		.fill(8, 56, 16, 1, "u")
		.fill(8, 59, 16, 1, "w")
		.fill(4, 24, 24, 3, "v")
		.fill(4, 24, 24, 1, "u")
		.fill(3, 20, 7, 3, "v")
		.fill(22, 20, 7, 3, "v")
		.fill(12, 17, 8, 3, "v")
		.fill(12, 17, 8, 1, "u")
		.fill(14, 20, 4, 5, "v");
	outline(sketch);
	wax(wax(wax(sketch, 5, 20, 9), 24, 20, 9), 14, 17, 9);
	return ground(sketch, 16, 59, 12, 4);
}

/** How many moments the flame of a candle has. */
export const CANDLE_FRAMES = 3;

/** The flame of a candle, by its foot in the middle of the lower side of a small grid. */
function drawCandleFlame(frame: number): Grid {
	let flames = [
		["..x..", "..u..", ".xux.", ".ugu.", ".xgx.", "..x.."],
		[".x...", ".xx..", ".uux.", ".ugu.", ".xgx.", "..x.."],
		["...x.", "..xx.", ".xuu.", ".ugu.", ".xgx.", "..x.."],
	];
	return new Sketch().stamp(flames[frame]!, 0, 0).tile();
}

/** The carpet of the aisle, two tiles wide, from the step of the altar to the door. */
function drawAisle(part: "n" | "m" | "s"): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let side = Math.min(x, 63 - x);
		let end = { n: y, m: TILE, s: TILE - 1 - y }[part];
		let inset = Math.min(side - 2, end);
		if (inset < 0) return null;
		if (inset === 0) return "0";
		if (inset < 3) return "u";
		if (inset < 4) return "w";
		if (inset < 9) return (x + y) % 6 < 2 ? "γ" : "δ";
		if (inset < 10) return "v";
		let far = Math.abs(x - 31.5) * 0.8 + Math.abs((y % 32) - 15.5);
		if (far < 3) return "R";
		if (far < 6) return "β";
		return far < 7.5 ? "ε" : band(grain(x, y, 316), [[0.07, "δ"]], "γ");
	});
}

/** The light a window leaves on the floor by day, leaning away from it, two tiles wide and two high. */
function drawSunbeam(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		let across = x - 5 - y * 0.36;
		let far = archAt(across, 60 - y, 11.5, 14, 12);
		if (y < 4 || far > 0) return null;
		let isLead = Math.abs(across - 11.5) < 0.6 || y % 14 === 3;
		if (isLead) return null;
		let pane = Math.floor((y - 4) / 14) + (across < 11.5 ? 0 : 2);
		return ["Ⅰ", "Ⅱ", "Ⅲ"][pane % 3]!;
	});
}

/** The colors that the glass leaves on the floor, over whatever is there. */
export const SUNBEAM_COLORS: Palette = { Ⅰ: "#ff8a7840", Ⅱ: "#ffe08a58", Ⅲ: "#74b0ff48" };

/** Every piece of the church. */
export const CHURCH_TILES: TileSet = {
	...drawGlass().cut("glass"),
	...drawNiche().cut("niche"),
	...drawBay().cut("bay"),
	...drawDais().cut("dais"),
	...drawGreatDais().cut("great-dais"),
	"offering-w": drawOffering(5).tile(),
	"offering-e": drawOffering(24).tile(),
	...drawOfferings().cut("vigil"),
	...drawStand().cut("candles"),
	...drawColumn().cut("column"),
	...drawFarAltar().cut("far-altar"),
	...drawMemorial().cut("memorial"),
	...drawAisle("n").cut("aisle-n"),
	...drawAisle("m").cut("aisle-m"),
	...drawAisle("s").cut("aisle-s"),
	...drawSunbeam().cut("sunbeam"),
	...Object.fromEntries(
		Array.from({ length: CANDLE_FRAMES }, (_, frame) => [
			`candle-${frame}`,
			drawCandleFlame(frame),
		]),
	),
};
