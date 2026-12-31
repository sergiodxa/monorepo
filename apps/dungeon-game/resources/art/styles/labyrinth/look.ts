/**
 * The Buried Labyrinth: courses of red brick under a frieze that never ends, columns that are thinner at their foot,
 * torches somebody keeps lit, and a floor of blue stone cut in squares.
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

/** One turn of the frieze, which joins the next one on both sides. */
const MEANDER = [
	"################",
	"#.............#.",
	"#.#########.#.#.",
	"#.#.......#.#.#.",
	"#.#.#####.#.#.#.",
	"#.#.#.....#.#.#.",
	"#.#.#######.#.#.",
	"#.#.........#.#.",
	"#.###########.#.",
].map((row) => Array.from(row));

/** The key of the frieze at a place of it: pale stone set in blue. */
function friezeAt(along: number, across: number): string {
	return MEANDER[across]?.[along % 16] === "#" ? "M" : "Q";
}

/** The key of a wall of bricks at a place of it, each course moved half a brick from the last. */
function brickAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 8);
	let shift = row % 2 === 0 ? 0 : 8;
	let line = y % 8;
	let across = (x + shift) % 16;
	let brick = Math.floor((x + shift) / 16) % 2;
	if (line === 7) return "E";
	if (across === 15) return "E";
	let worn = grain(brick + 3, row, salt + 21);
	if (line === 0) return worn > 0.75 ? "B" : "A";
	if (across === 0) return "B";
	if (line === 6 || across === 14) return "D";
	if (grain(x >> 1, y >> 1, salt + 22) < 0.1) return "D";
	if (worn > 0.82) return "D";
	return worn < 0.25 ? "B" : "C";
}

/** The far wall: a cornice, the frieze, the bricks, and a band of dark stone at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 2 || y === 17 || y === 63) return "0";
		if (y < 5) return y === 2 ? "M" : "N";
		if (y === 5) return "0";
		if (y === 6 || y === 16) return "Q";
		if (y < 16) return friezeAt(x, y - 7);
		if (y > 55) {
			if (y === 56) return "0";
			if (x % 16 === 15) return "0";
			return y === 57 ? "R" : band(grain(x >> 1, y >> 1, 23), [[0.2, "Z"]], "P");
		}
		let isEdge = x < 16 && y % 16 > 7 ? x < 8 || x > 23 : x < 1 || x > 30;
		return brickAt(x, y + 6, isEdge ? 0 : salt);
	});
}

/** The keys across a column, from its lit edge to its shaded one. */
const SHAFT = "HHGGGGHHIIIJ";

/** A column at a pixel: a round black cap, a red shaft thinner toward its foot, and its base. */
function columnAt(x: number, y: number, top: number, foot: number): string | null {
	let far = Math.abs(x - 15.5);
	let cap = y - top;
	if (cap < 0 || y > foot) return null;
	if (cap < 4) return outlined(far, 11, cap === 0, cap === 1 ? "M" : "N");
	if (cap < 11) {
		let half = [8, 9.5, 10, 10, 9.5, 8.5, 7][cap - 4]!;
		return outlined(far, half, false, x < 12 && cap < 8 ? "R" : "P");
	}
	if (cap < 13) return outlined(far, 7, cap === 12, "y");
	if (y > foot - 5)
		return outlined(far, y > foot - 3 ? 9.6 : 8, y === foot, y > foot - 3 ? "N" : "M");
	let half = 7.4 - ((y - top) / (foot - top)) * 1.8;
	let across = Math.floor(((x - 15.5 + half) / (half * 2)) * SHAFT.length);
	return outlined(far, half, false, SHAFT[across] ?? "J");
}

/** A key inside of a shape, its outline at the border, or nothing past it. */
function outlined(far: number, half: number, isEnd: boolean, key: string): string | null {
	if (far > half) return null;
	return isEnd || far > half - 1 ? "0" : key;
}

/** A shelf in the wall with a double axe over it, as an altar has. */
function drawAltar(): Sketch {
	return drawFace()
		.each((x, y) => {
			let isIn = x > 4 && x < 27 && y > 22 && y < 53;
			if (!isIn) return null;
			let isEdge = x < 7 || x > 24 || y < 25;
			if (!isEdge) return y === 25 || x === 7 ? "0" : "Z";
			return x === 5 || y === 23 ? "M" : "N";
		})
		.each((x, y) => {
			let far = Math.abs(x - 15.5);
			if (y > 28 && y < 50 && far < 1) return x < 16 ? "y" : "3";
			let down = Math.abs(y - 34);
			if (far > 7 || far < 1 || down > 1.4 + far * 0.75) return null;
			if (far > 5.4) return "i";
			return y < 34 ? "K" : "k";
		})
		.fill(3, 50, 26, 1, "M")
		.fill(3, 51, 26, 2, "N")
		.fill(3, 53, 26, 1, "0");
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance > 14) return distance === 16 ? "M" : "N";
		if (distance === 14) return "0";
		if (distance > 9) return distance === 12 && along % 8 < 5 ? "M" : "Q";
		if (distance === 9) return "0";
		if (along % 8 === 7) return "E";
		let key = "0IIHHHHGG"[distance]!;
		return grain(along >> 3, distance >> 2, 24) < 0.25 && key === "H" ? "I" : key;
	},
	trim: (distance, along) => {
		if (distance < 1 || distance === 7) return "0";
		if (distance > 7) return null;
		if (along % 16 === 15) return "0";
		if (distance === 1) return "G";
		return distance > 5 ? "J" : band(grain(along >> 2, distance >> 1, 25), [[0.3, "J"]], "I");
	},
	dimmed: { G: "H", H: "I", I: "J", M: "N", N: "k", Q: "P" },
	jamb: (across, y) => {
		if (y < 2) return null;
		if (y < 12 && across < 16) {
			if (y === 2 || y === 11 || across === 15) return "0";
			return ["M", "N", "N", "N", "N", "N", "k", "k"][y - 3]!;
		}
		return across > 9 ? null : (["0", "G", "G", "H", "H", "H", "I", "I", "J", "0"][across] ?? null);
	},
	beyond: "X",
};

/** The floor: blue stone cut in squares, and the frieze of the walls on the long ones. */
function drawStone(sides: string, tone: 0 | 1, salt: number, shape: string): Grid {
	let isLong = tone === 1 && (shape.startsWith("wide") || shape.startsWith("tall"));
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0 || lit < 0) return "d";
			if (lit === 0) return "f";
			if (shaded === 1) return "c";
			let along = shape.startsWith("tall") ? y : x;
			let across = shape.startsWith("tall") ? x : y;
			if (isLong && across > 10 && across < 20 && grain(x >> 1, y >> 1, salt + 26) > 0.07)
				return MEANDER[across - 11]?.[along % 16] === "#" ? "e" : "c";
			let speck = grain(x, y, salt + 27);
			if (speck > 0.985) return "f";
			if (speck < 0.02) return "c";
			let worn = drift(x, y, salt);
			if (worn > 0.64) return "b";
			return tone === 1 && worn < 0.5 ? "e" : "a";
		})
		.tile();
}

/** The way through a door: three long slabs. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isTurned ? x : y;
			let line = across % 11;
			if (line === 0) return "f";
			if (line === 10 || across === 31) return "d";
			return grain(x >> 1, y >> 1, 28) < 0.12 ? "c" : "b";
		})
		.tile();
}

/** A torch on its ring, which leans to one side and then the other. */
function drawTorch(lean: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let far = Math.abs(x - 15.5);
			if (y > 19 && y < 30 && far < 2.6) return "0UUVV0"[Math.round(x - 13)] ?? "0";
			if (y > 16 && y < 21 && far < 5) {
				if (far > 3.8 || y === 20) return "0";
				return y === 17 ? "y" : "V";
			}
			if (y > 17 || y < 2) return null;
			let up = (17 - y) / 15;
			let sway = Math.sin(up * 4 + lean) * up * 2.6 + lean * up * 1.4;
			let half = Math.sin(Math.min(1, up * 1.1 + 0.26) * Math.PI) * 5.6;
			let out = Math.abs(x - 15.5 - sway) / half;
			if (half <= 0 || out > 1) return null;
			if (out < 0.36 && up < 0.5) return "1";
			return out < 0.7 && up < 0.8 ? "2" : "3";
		})
		.tile();
}

/** A column in the middle of a room. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => columnAt(x, y, 3, 61));
}

/** A column against the far wall, under the frieze. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => columnAt(x, y, 17, 62));
}

/** The dark past the walls, where more walls turn. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let isWall = MEANDER[Math.floor(y / 4) % 8]?.[(Math.floor(x / 4) + index * 3) % 16] === "#";
			if (!isWall || (x + index) % 32 < 3) return "X";
			return y % 4 === 0 ? "Y" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let sherd: Grid = [".00..", "0CB0.", "0DCB0", ".0000"];
	let pebble: Grid = [".0.", "0b0", ".0."];
	let bone: Grid = ["m...m", "mmmmm", "n...n"];
	return {
		...nameSlabs(drawStone),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[sherd, 5, 6],
				[pebble, 13, 11],
			]),
			drawScatter([[bone, 18, 19]]),
			drawScatter([
				[sherd, 7, 24],
				[pebble, 24, 25],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[pebble, 7, 9],
				[sherd, 21, 17],
			]),
			drawScatter([[pebble, 19, 21]]),
			drawScatter([[bone, 11, 10]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawAltar()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawTorch(-0.8),
		"vein-1": drawTorch(0),
		"vein-2": drawTorch(0.8),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: red brick, pale stone set in blue, and a floor as cold as the walls are warm. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffbd8",
	2: "#ffc848",
	3: "#ee6c2c",
	a: "#3c4a5c",
	b: "#4a5a6c",
	c: "#2f3a4c",
	d: "#1e2434",
	e: "#445264",
	f: "#5e7084",
	m: "#d4ccb4",
	n: "#8c8474",
	A: "#f0906c",
	B: "#d8704c",
	C: "#c05a40",
	D: "#9c4438",
	E: "#602c30",
	G: "#cc6048",
	H: "#a04438",
	I: "#743034",
	J: "#4c222c",
	M: "#f4e4bc",
	N: "#c4a880",
	k: "#80684c",
	Q: "#34588c",
	P: "#262838",
	R: "#4c5068",
	Z: "#16141f",
	T: "#ffd8b4",
	U: "#a87c50",
	V: "#745038",
	X: "#161220",
	Y: "#2a2034",
	y: "#e8b848",
	i: "#f0f4fc",
	K: "#b0b0c4",
};

/** The look of the labyrinth. */
export const LABYRINTH_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#1b1632", strength: 0.95 },
			vein: {
				reach: [
					[26, 1],
					[35, 0.7],
					[44, 0.4],
					[53, 0.18],
				],
				tint: "#ff9c4c",
				rings: [
					[10, 0.26],
					[21, 0.15],
					[36, 0.08],
				],
				pace: 0.14,
			},
			floor: null,
		},
	}),
};
