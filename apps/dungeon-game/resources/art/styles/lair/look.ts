/**
 * The Wolf's Lair: raw gray rock scored by claws too large to be of any wolf, the broken chain that once held it, runes
 * that still burn red, bones at the foot of the walls, and deep snow that is not all white.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { drawScatter, drift, nameMarks, nameSlabs, SHADES, SHADOWS } from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";
import { drawPatchTiles } from "../crypt/patches";

/** The middle of each boulder of the wall, in pixels; they go on from one tile to the next. */
const BOULDERS = [
	[6, 8],
	[23, 12],
	[13, 25],
	[30, 29],
	[7, 42],
	[22, 45],
	[14, 60],
	[31, 62],
] as const;

/** Raw rock: boulders pressed against each other, each one lit from the upper left. */
function rockAt(x: number, y: number, salt: number): string {
	let near = { far: Infinity, x: 0, y: 0 };
	let next = Infinity;
	for (let [left, top] of BOULDERS) {
		for (let turn of [-TILE, 0, TILE]) {
			let [right, down] = [x - left - turn, y - top];
			let far = Math.hypot(right * 0.85, down);
			if (far >= near.far) {
				next = Math.min(next, far);
				continue;
			}
			next = near.far;
			near = { far, x: right, y: down };
		}
	}
	let edge = next - near.far;
	if (edge < 1.1) return "0";
	let slope = near.x + near.y;
	if (edge < 2.6) return slope < 0 ? "A" : "E";
	let pit = (grain(x >> 1, y >> 1, salt) - 0.5) * 5;
	return band(
		slope + pit,
		[
			[-7, "B"],
			[6, "C"],
		],
		"D",
	);
}

/** The key of a pixel of the four cuts a claw left, from the upper right to the lower left. */
function clawAt(
	x: number,
	y: number,
	[left, top]: readonly [number, number],
	tall: number,
): string | null {
	let down = y - top;
	if (down < 0 || down > tall) return null;
	let along = Math.round(x - left + down * 0.35 - Math.sin((down / tall) * Math.PI) * 1.5);
	let index = Math.floor(along / 6);
	if (index < 0 || index > 3) return null;
	let isShort = (index === 0 && down > tall * 0.75) || (index === 3 && down < tall * 0.2);
	if (isShort) return null;
	let cut = along - index * 6;
	if (cut === 2) return "P";
	return cut < 2 ? "0" : null;
}

/** The far wall: rock under a lip of snow, with claw marks on some, and snow with old blood at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let lip = 5 + Math.round(Math.sin((x / TILE) * Math.PI * 4) * 1.5 + 1.5);
		if (y === 0 || y === 63) return "0";
		if (y < lip) return y < 3 ? "g" : "h";
		if (y === lip) return "0";
		let heap = 5 + Math.round(Math.sin((x / TILE) * Math.PI * 2 + 1) * 2 + 1);
		if (63 - y < heap) {
			if (salt > 0 && grain(x >> 2, y >> 1, salt + 40) > 0.7 && x > 4 && x < 27) return "R";
			return 63 - y > heap - 2 ? "g" : "h";
		}
		if (63 - y === heap) return "0";
		let claw = salt > 1 ? clawAt(x, y, [salt === 2 ? 12 : 9, 15], 34) : null;
		return claw ?? rockAt(x, y, x < 3 || x > 28 ? 0 : salt);
	});
}

/** One link of a chain from its front, and one from its side. */
const LINKS: readonly [Grid, Grid] = [
	["0MMMM0", "MN00Mn", "M0..0n", "M0..0n", "Mn00nn", "0nnnn0"],
	[".0M0.", ".0M0.", ".0N0.", ".0n0.", ".0n0."],
];

/** A ring in the rock with what is left of a chain, whose last link was pulled open. */
function drawChain(): Sketch {
	let sketch = drawFace(1).stamp(
		["..0000..", ".0MMMM0.", "0MN00Mn0", "0M0..0n0", "0Mn00nn0", ".0nnnn0.", "..0000.."],
		12,
		12,
	);
	for (let [index, y] of [17, 21, 26, 30, 35].entries())
		sketch.stamp(LINKS[index % 2 === 0 ? 1 : 0], index % 2 === 0 ? 14 : 13, y);
	return sketch.stamp(["0MM..M0", "M0...0n", "M0...00", "Mn0....", "0nnn0.."], 12, 40);
}

/** A hole in the rock where something slept, with the bones it left in front. */
function drawDen(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 13, (y - 44) / 21) + grain(x >> 1, y >> 1, 97) * 0.05;
			if (far > 1.12 || y > 58) return null;
			if (far > 1) return "0";
			return far > 0.88 ? "E" : "Z";
		})
		.stamp(
			[
				"..0000000...",
				".0qqqqqqq0..",
				"0qqqqqqqqq0.",
				"0q00qq00qp0.",
				"0q00qq00qpp0",
				".0qqq0qqqp0.",
				"..0q0q0q0p0.",
				"...0000000..",
			],
			4,
			49,
		)
		.stamp([".00.....00.", "0qq000000qq0", "0qqqqqqqqqp0", ".00000000p0.", "........00.."], 17, 53);
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		let lip = 3 + Math.round(Math.sin((along / TILE) * Math.PI * 4) + 1);
		if (distance < lip) return distance === 1 ? "g" : "h";
		if (distance === lip) return "0";
		let row = (along + (distance >> 1)) % 16;
		if (row === 0) return "0";
		if (row === 1) return "G";
		if (distance > 14) return "J";
		return band(
			grain(along >> 1, distance >> 1, 98),
			[
				[0.24, "I"],
				[0.92, "H"],
			],
			"G",
		);
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 4) return distance === 1 ? "g" : "h";
		return grain(along >> 1, distance, 99) > 0.6 ? "J" : "I";
	},
	dimmed: { g: "h", h: "U", G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		let wide = 7 + Math.round(Math.sin(y / 6) * 1.6);
		if (across > wide) return null;
		if (across === wide || y < 1) return "0";
		return y < 5
			? "h"
			: band(
					across / wide,
					[
						[0.3, "B"],
						[0.7, "C"],
					],
					"E",
				);
	},
	beyond: "X",
};

/** The floor: frozen earth, trampled, with snow only in what is left of the prints. */
function drawEarth(_sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let pit = drift(x, y, salt);
			let fleck = grain(x, y, salt + 50);
			if (fleck > 0.985) return "b";
			if (fleck < 0.018) return "d";
			let clod = grain(x >> 2, y >> 1, salt + 51);
			if (pit > 0.64) return clod > 0.7 ? "f" : "e";
			if (pit < 0.32) return "c";
			return tone === 1 && clod > 0.8 ? "e" : "a";
		})
		.tile();
}

/** The way through a door: earth beaten by everything that has gone through it. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isTurned ? x : y;
			let wave =
				(across + Math.round(Math.sin(((isTurned ? y : x) / TILE) * Math.PI * 2) * 2) + 32) % 16;
			if (wave === 0) return "d";
			if (wave === 1) return "f";
			return grain(x, y, 52) < 0.1 ? "c" : "e";
		})
		.tile();
}

/** Runes cut in the rock, still lit: the words that held the wolf. */
function drawRunes(places: ReadonlyArray<readonly [rune: Grid, x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [rune, left, top] of places)
		sketch.each((x, y) => {
			let at = (column: number, row: number): string | undefined =>
				rune[row - top]?.[column - left];
			if (at(x, y) === "x") return at(x - 1, y) === "x" || at(x, y - 1) === "x" ? "2" : "1";
			let isNear = [
				[1, 0],
				[-1, 0],
				[0, 1],
				[0, -1],
			].some(([right, down]) => at(x + right!, y + down!) === "x");
			return isNear ? "3" : null;
		});
	return sketch.tile();
}

/** Three runes: strokes of two pixels, as an axe would cut them. */
const RUNES: readonly [Grid, Grid, Grid] = [
	["xx....", "xxxx..", "xx.xx.", "xx..xx", "xxxx..", "xx.xx.", "xx..xx", "xx....", "xx...."],
	["..xx..", ".xxxx.", "xxxxxx", "xxxxxx", "x.xx.x", "..xx..", "..xx..", "..xx..", "..xx.."],
	["xx..xx", "xxx.xx", "xxxxxx", "xx.xxx", "xx..xx", "xx..xx", "xxx.xx", "xxxxxx", "xx.xxx"],
];

/** A rock of ice in the middle of a room, scored by the same claws. */
function drawIceRock(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let left = 3 + Math.max(0, 24 - y) * 0.5 + (y > 44 ? 0 : 2);
			let right = 28 - Math.max(0, 30 - y) * 0.45;
			let top = 8 + Math.abs(x - 13) * 0.55;
			if (x < left || x > right || y < top || y > 60) return null;
			if (x < left + 1 || x > right - 1 || y < top + 1 || y === 60) return "0";
			let ridge = 13 + (y - 8) * 0.1;
			if (y > 55) return "h";
			if (x < ridge - 5) return y < 30 ? "t" : "u";
			if (x < ridge) return y < 24 ? "g" : "t";
			if (Math.abs(x - ridge) < 1) return "g";
			return x > right - 5 || y > 48 ? "W" : "V";
		})
		.each((x, y) => {
			let key = clawAt(x, y, [11, 26], 20);
			if (key === null) return null;
			return key === "0" ? "W" : "g";
		});
}

/** The dark past the walls, with the odd edge of rock. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 53) > 0.994 ? "Y" : "X";
			let edge = (y + (x >> 1) + index * 6) % 32;
			return edge === 0 && grain(x >> 3, y >> 4, index + 9) > 0.45 ? "Y" : "X";
		})
		.tile();
}

/** Deep snow: a bank thick enough to throw a shadow, with soft hollows and nothing that repeats at a glance. */
function snowAt(x: number, y: number, depth: number, bits: number): string {
	if (depth < 1) return "v";
	let isFoot = y > 16 && ((bits >> 2) & 1) === 0;
	if (isFoot && depth < 5) return depth < 4 ? "U" : "h";
	if (depth < 3) return "w";
	let hollow = drift(x, y, 57);
	if (hollow > 0.84) return "h";
	if (hollow < 0.26) return "w";
	return grain(x, y, 58) > 0.99 ? "h" : "g";
}

/** Old blood in the snow, pale where it has spread. */
function drawStain(salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let far = Math.hypot((x - 16) / 11, (y - 16) / 7) + (drift(x, y, salt) - 0.5) * 1.1;
			if (far > 1) return grain(x >> 1, y >> 1, salt) > 0.97 && far < 1.4 ? "R" : null;
			return far > 0.55 ? "R" : "r";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let blood: Grid = [".rr..", "rrRr.", ".RRrr", "...r."];
	let drops: Grid = ["r..", "...", ".rr"];
	let bone: Grid = ["q....q", "qqqqqq", "p....p"];
	let link: Grid = ["0MM0", "M00n", "0nn0"];
	let snow: Grid = [".gg.", "ghhg", ".hh."];
	return {
		...nameSlabs(drawEarth),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[blood, 5, 6],
				[drops, 12, 9],
			]),
			drawScatter([
				[snow, 18, 19],
				[snow, 13, 23],
			]),
			drawScatter([
				[drops, 6, 26],
				[blood, 22, 24],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[bone, 7, 9],
				[snow, 21, 17],
			]),
			drawScatter([
				[link, 19, 21],
				[link, 22, 22],
			]),
			drawScatter([
				[snow, 9, 11],
				[bone, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawChain()),
		...halves("niche", drawDen()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawRunes([
			[RUNES[0], 4, 10],
			[RUNES[1], 13, 11],
			[RUNES[2], 22, 10],
		]),
		"vein-1": drawRunes([
			[RUNES[2], 7, 12],
			[RUNES[0], 17, 10],
		]),
		"vein-2": drawRunes([[RUNES[1], 13, 11]]),
		...halves("pillar", drawIceRock()),
		...drawPatchTiles("snow", snowAt),
		"snow-stain-0": drawStain(59),
		"snow-stain-1": drawStain(60),
	};
}

/** Its colors: gray rock with a little fur in it, frozen earth, dirty snow, and red. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fff0d8",
	2: "#ff6c50",
	3: "#8c1c30",
	a: "#383038",
	b: "#6c6068",
	c: "#312a33",
	d: "#241d26",
	e: "#3f363e",
	f: "#4a4048",
	A: "#ccc0b8",
	B: "#a09490",
	C: "#847878",
	D: "#686064",
	E: "#484248",
	P: "#d8ccc4",
	T: "#ece4dc",
	G: "#8c8280",
	H: "#686064",
	I: "#544c52",
	J: "#383238",
	g: "#f0f2fa",
	h: "#c8d0e4",
	U: "#94a0c4",
	w: "#ffffff",
	v: "#4c5680",
	r: "#a82838",
	R: "#d87880",
	M: "#c0b4ac",
	N: "#f0e8e0",
	n: "#645c60",
	q: "#e8dcc4",
	p: "#a89484",
	t: "#b4e0f0",
	u: "#84b8d8",
	V: "#5c90bc",
	W: "#3c6490",
	X: "#121014",
	Y: "#282228",
	Z: "#0c0a0e",
};

/** The look of the lair. */
export const LAIR_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#181833", strength: 0.95 },
			vein: {
				reach: [
					[20, 1],
					[27, 0.7],
					[34, 0.4],
					[41, 0.18],
				],
				tint: "#ff5440",
				rings: [
					[9, 0.22],
					[18, 0.13],
					[28, 0.06],
				],
				pace: 0.25,
			},
			floor: null,
		},
	}),
};
