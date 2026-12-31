/**
 * The Frozen Crypt: dressed stone the color of dusk, candles that burn blue, kings who stand in their niches, a floor
 * of dark slabs with a silver line, and clear ice with more kings under it.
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
import {
	drawScatter,
	drift,
	edgesOf,
	nameMarks,
	nameSlabs,
	SHADES,
	SHADOWS,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

import { drawPatchTiles } from "./patches";

/** Blocks of dressed stone in even rows, each with a lit edge and a shaded one. */
function blockAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 12);
	let [along, down] = [(x + (row % 2) * 8) % 16, y % 12];
	if (down === 11 || along === 15) return "0";
	if (down === 0) return "A";
	if (along === 0) return "B";
	if (down === 10 || along === 14) return "E";
	let block = Math.floor(((x + (row % 2) * 8) % TILE) / 16);
	let pit = grain(x >> 1, y >> 1, salt + row * 3 + block);
	return band(
		pit,
		[
			[0.1, "D"],
			[0.9, "C"],
		],
		"B",
	);
}

/** The far wall: a frieze of crowns at the top, dressed stone, and a step of silver at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 2 || y === 14 || y === 63) return "0";
		if (y < 14) {
			if (y === 2) return "T";
			if (y === 13) return "V";
			let tooth = Math.abs(((x + 8) % 16) - 7.5);
			let isCrown =
				y > 4 && y < 12 && (y > 8 ? tooth < 5.6 : [0, 1, 4, 5].includes(Math.floor(tooth)));
			if (!isCrown) return "W";
			return y === 9 ? "T" : "U";
		}
		if (y === 58) return "T";
		if (y > 58) return y > 61 ? "V" : "U";
		if (y === 57) return "0";
		let isEdge = x < 3 || x > 28;
		return blockAt(x, y - 15, isEdge ? 0 : salt);
	});
}

/** A flame that burns blue over its candle, by its foot. */
const CANDLE: Grid = [
	"..1..",
	".121.",
	".121.",
	".232.",
	"..3..",
	".www.",
	".wSS.",
	".wSS.",
	".wSS.",
];

/** A half column against the wall, with a shelf of candles. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			if (x < 8 || x > 23 || y < 12 || y > 61) return null;
			if (x === 8 || x === 23 || y === 12 || y === 61) return "0";
			let isWide = y < 19 || y > 53;
			if (!isWide && (x < 11 || x > 20)) return x === 10 || x === 21 ? "0" : null;
			if (y === 18 || y === 54) return "0";
			let across = (x - 8) / 15;
			return band(
				across,
				[
					[0.3, "A"],
					[0.5, "B"],
					[0.75, "C"],
				],
				"D",
			);
		})
		.fill(5, 42, 22, 1, "0")
		.fill(5, 43, 22, 2, "U")
		.fill(5, 45, 22, 1, "V")
		.fill(5, 46, 22, 1, "0")
		.stamp(CANDLE, 6, 33)
		.stamp(CANDLE, 13, 31)
		.fill(14, 40, 3, 2, "w")
		.stamp(CANDLE, 21, 33);
}

/** A king in his niche behind a sheet of ice: his crown, his beard and his hands over a sword. */
const KING: Grid = [
	"...y.yy.y...",
	"...yyyyyy...",
	"...VyyyyV...",
	"..0ssssss0..",
	"..0s0ss0s0..",
	"..0ssssss0..",
	"..0wwwwww0..",
	".00wwwwww00.",
	"0rr0wwww0rr0",
	"0rrr0ww0rrr0",
	"0rrrr00rrrR0",
	"0rrryssyrrR0",
	"0rrr0ss0rrR0",
	".0rr0NN0rR0.",
	".0rr0NN0rR0.",
	".0rr0NN0rR0.",
	".0rr0NN0rR0.",
	".0rR0NN0RR0.",
	".0rR0NN0RR0.",
	"..0000000...",
];

/** A niche with a king who stands in ice. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = y < 30 ? Math.hypot((x - 15.5) / 11, (y - 30) / 13) : Math.abs(x - 15.5) / 11;
			if (far > 1.12 || y < 16 || y > 56) return null;
			if (far > 1) return x < 16 ? "T" : "V";
			return far > 0.9 ? "0" : "Z";
		})
		.stamp(KING, 10, 28)
		.each((x, y) => {
			if (y < 22 || y > 52 || Math.abs(x - 15.5) > 9) return null;
			let line = (x + y) % 17;
			return line === 0 || line === 3 ? "K" : null;
		})
		.fill(5, 50, 22, 1, "T")
		.fill(5, 51, 22, 4, "U")
		.fill(5, 55, 22, 1, "V");
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 4) return ["0", "T", "U", "V"][distance]!;
		if (distance === 4) return "0";
		let row = along % 16;
		if (row === 15) return "0";
		if (row === 0) return "G";
		if (distance === 5) return "G";
		if (distance > 14 || row === 14) return "J";
		return grain(along >> 1, distance >> 1, 61) < 0.16 ? "I" : "H";
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 3) return distance === 1 ? "T" : "U";
		if (along % 16 === 15) return "0";
		if (distance === 3) return "G";
		return distance > 6 ? "J" : "H";
	},
	dimmed: { T: "U", U: "V", G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		if (across < 3) return "T";
		return across > 5 ? "V" : "U";
	},
	beyond: "X",
};

/** The floor: polished slabs, dark, with a silver line in the ones that are whole. */
function drawSlab(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let near = Math.min(lit, shaded);
			if (near < 0 || lit === 0) return "d";
			if (shaded === 0) return "d";
			if (lit === 1) return "f";
			if (near === 4) return tone === 1 ? "b" : "e";
			let cloud = drift(x, y, salt);
			if (cloud > 0.7) return tone === 1 ? "e" : "a";
			return tone === 1 ? "a" : "c";
		})
		.tile();
}

/** The way through a door: a slab with a line of silver along it. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			if (across === 0) return "f";
			if (across === 15) return "d";
			return across === 7 ? "b" : "a";
		})
		.tile();
}

/** Candles on a ledge of the wall, by where each one stands, in pixels. */
function drawCandles(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places)
		sketch
			.stamp(CANDLE, x, y)
			.fill(x - 1, y + 9, 7, 1, "T")
			.fill(x - 1, y + 10, 7, 2, "V")
			.fill(x - 1, y + 12, 7, 1, "0");
	return sketch.tile();
}

/** A tomb that stands in the middle of a room: its lid with a sword carved on it, and candles at its foot. */
function drawTomb(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (x < 4 || x > 27 || y < 6 || y > 60) return null;
			let top = 6 + Math.max(0, Math.abs(x - 15.5) - 5) * 0.9;
			if (y < top) return null;
			if (x === 4 || x === 27 || y === 60 || y < top + 1 || y === 47) return "0";
			if (y === 48) return "T";
			if (y > 48) return y > 57 ? "V" : "U";
			if (x === 5 || y < top + 2) return "A";
			if (x > 24) return "D";
			if (x === 7 || x === 24) return "E";
			return grain(x >> 1, y >> 1, 66) < 0.14 ? "C" : "B";
		})
		.fill(15, 17, 2, 24, "N")
		.fill(17, 17, 1, 24, "E")
		.fill(11, 34, 10, 2, "y")
		.fill(11, 36, 10, 1, "E")
		.fill(15, 36, 2, 6, "V")
		.stamp(["y.yy.y", "yyyyyy", "VyyyyV"], 13, 11)
		.stamp(CANDLE, 5, 49)
		.stamp(CANDLE, 22, 49);
}

/** The dark past the walls, with the rows of its stone barely in sight. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let row = Math.floor(y / 16);
			let isJoint = y % 16 === 0 || (x + (row % 2) * 8 + index * 4) % 16 === 0;
			return isJoint && grain(x >> 3, y >> 3, index) > 0.5 ? "Y" : "X";
		})
		.tile();
}

/** Clear ice: a pale lip, deep blue under it, long scratches and bubbles that go on from tile to tile. */
function iceAt(x: number, y: number, depth: number): string {
	if (depth < 1) return "0";
	if (depth < 2.4) return y < 16 ? "g" : "h";
	if (depth < 4) return "i";
	let scratch = (x * 2 + y * 3) % 32;
	if (scratch < 1 && (x + y * 2) % 32 < 9) return "h";
	if ((x + TILE - y) % 32 === 9 && y > 13 && y < 22) return "i";
	if (grain(x, y, 70) > 0.988) return "g";
	return drift(x, y, 71) > 0.62 ? "j" : "k";
}

/** A king under the ice, seen from above: a crown, a pale face and a robe that the depth swallows. */
function drawDeepKing(): Sketch {
	let sketch = new Sketch(TILE * 2);
	return sketch
		.each((x, y) => {
			let wide = y < 30 ? 6 : 6 + Math.min(4, (y - 30) * 0.4) - Math.max(0, y - 48) * 0.2;
			let across = Math.abs(x - 15.5);
			if (y < 26 || y > 55 || across > wide) return null;
			if (across > wide - 1) return "l";
			if (across < 1.5 && y > 32) return "h";
			return y > 46 ? "l" : "m";
		})
		.each((x, y) => {
			if (Math.hypot((x - 15.5) / 5, (y - 22) / 6) >= 1) return null;
			return y > 24 ? "i" : "h";
		})
		.stamp(["Q.QQ.Q", "QQQQQQ", "qQQQQq"], 13, 13)
		.fill(13, 21, 2, 1, "l")
		.fill(17, 21, 2, 1, "l")
		.each((x, y) => ((x * 2 + y * 3) % 32 < 2 && y > 10 && y < 58 && x > 7 && x < 25 ? "i" : null));
}

/** Its tiles. */
function drawTiles(): TileSet {
	let wax: Grid = [".ww.", "wSSw", ".SS."];
	let chip: Grid = [".B0", "BD0", "00."];
	let coin: Grid = ["yy.", "yV0", ".00"];
	return {
		...nameSlabs(drawSlab),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[wax, 5, 6],
				[coin, 11, 9],
			]),
			drawScatter([
				[coin, 18, 19],
				[chip, 14, 24],
			]),
			drawScatter([
				[wax, 24, 25],
				[wax, 20, 27],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[chip, 7, 9],
				[chip, 21, 17],
			]),
			drawScatter([
				[chip, 19, 21],
				[coin, 8, 14],
			]),
			drawScatter([
				[coin, 11, 10],
				[chip, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawCandles([
			[5, 8],
			[13, 12],
			[21, 9],
		]),
		"vein-1": drawCandles([
			[8, 11],
			[17, 7],
		]),
		"vein-2": drawCandles([[13, 9]]),
		...halves("pillar", drawTomb()),
		...drawPatchTiles("ice", iceAt),
		...halves("ice-king", drawDeepKing()),
	};
}

/** Its colors: dusk on the stone, silver on its edges, and a blue that no warm fire gives. */
const PALETTE: Palette = {
	...SHADES,
	1: "#f0fcff",
	2: "#70c8ff",
	3: "#3c64e8",
	a: "#2c2a48",
	b: "#54547c",
	c: "#242240",
	d: "#14122a",
	e: "#34325a",
	f: "#46446c",
	A: "#c0bcd8",
	B: "#9490b8",
	C: "#807ca8",
	D: "#686490",
	E: "#4a4670",
	G: "#8884b0",
	H: "#605c88",
	I: "#504c78",
	J: "#383458",
	T: "#dce4f4",
	U: "#9ca4c4",
	V: "#606890",
	W: "#443c6c",
	X: "#0e0c1c",
	Y: "#1c1a34",
	Z: "#1c2c58",
	K: "#6cb4e8",
	N: "#dce8f8",
	w: "#f4f0e8",
	S: "#b8b0c4",
	s: "#a8c4d8",
	r: "#8c3c64",
	R: "#5c2850",
	y: "#e8c060",
	g: "#f0fcff",
	h: "#b0e4f8",
	i: "#74bce4",
	j: "#33709f",
	k: "#2a618f",
	l: "#1c4880",
	m: "#54508c",
	q: "#a08860",
	Q: "#d8cc90",
};

/** The look of the crypt. */
export const CRYPT_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#111845", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#58a0ff",
				rings: [
					[9, 0.26],
					[18, 0.16],
					[30, 0.08],
				],
				pace: 0.9,
			},
			floor: null,
		},
	}),
};
