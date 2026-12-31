/**
 * The Gate of Demons: halls of blood red marble with pointed arches and horns of bone over them, a floor of pale ash slabs
 * where the glyphs are carved, and a dark carpet at each door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { DoorLook } from "../../strata/doors";
import type { SlabShape } from "../../strata/texture";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import {
	drawScatter,
	drift,
	edgesOf,
	nameMarks,
	nameSlabs,
	rekey,
	SHADES,
	SHADOWS,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** Whether a pixel is under the pointed arch of a wall, and how far in from its edge. */
function insideArch(x: number, y: number): number {
	let off = Math.abs(x - 15.5);
	if (y > 56) return -1;
	let half = y >= 30 ? 10.5 : 10.5 * Math.sqrt(Math.max(0, 1 - ((30 - y) / 18) ** 1.6));
	return y < 12 ? -1 : half - off;
}

/** The key of the marble of the walls: great blocks, each lit along its upper left. */
function marbleAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 14);
	let within = (x + (row % 2) * 16) % 32;
	let down = y % 14;
	if (down === 13 || within === 31) return "0";
	if (down === 0 || within === 0) return "A";
	if (down === 12 || within === 30) return "D";
	let vein = Math.abs(((x + y * 0.7 + drift(x % 32, y % 32, salt) * 16) % 41) - 20);
	return vein < 0.9 ? "C" : "B";
}

/** The far wall, with a cornice of bone teeth along its top. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y < 3) return "0";
		if (y < 6) return y === 3 ? "T" : "U";
		if (y < 12) {
			let off = Math.abs((x % 8) - 3.5);
			if (off >= (12 - y) * 0.6) return "0";
			return x % 8 < 4 ? "T" : "U";
		}
		if (y > 57)
			return band(
				y,
				[
					[59, "0"],
					[60, "A"],
					[63, "D"],
				],
				"0",
			);
		return marbleAt(x, y, salt);
	});
}

/** An arch closed with darker marble, or open on the fire of the other side. */
function drawArch(isOpen: boolean): Sketch {
	return drawFace().each((x, y) => {
		let within = insideArch(x, y);
		if (within < -3 || y > 57) return null;
		if (within < -2) return y < 12 ? null : "0";
		if (y > 56 && within < 0) return "0";
		if (within < 0) return x < 16 ? "T" : "U";
		if (within < 1) return "0";
		if (!isOpen) return within < 3 ? "E" : "D";
		let height = 57 - y;
		let tongue = 15 + Math.sin(x * 0.9) * 6 + Math.sin(x * 0.4 + 1) * 5;
		if (height < tongue * 0.45) return "1";
		if (height < tongue * 0.8) return "2";
		return height < tongue * 1.15 ? "3" : "Z";
	});
}

/** A column with two horns for a capital. */
function drawPost(): Sketch {
	let keys = "0TAABBBBBCCDDDE0";
	return drawFace().each((x, y) => {
		let off = Math.abs(x - 15.5);
		if (y > 1 && y < 16) {
			let bend = 3 + Math.sin(((16 - y) / 14) * 2.2) * 10;
			let thick = 1 + (y / 16) * 3;
			if (Math.abs(off - bend) < thick) return x < 16 ? "T" : "U";
			if (Math.abs(off - bend) < thick + 1) return "0";
		}
		let key = keys[x - 8];
		if (key === undefined || y < 14) return null;
		if (y === 14 || y === 20 || y === 55 || y === 63) return "0";
		if (y > 55) return y < 58 ? "T" : "U";
		return y < 20 && key !== "0" ? "U" : key;
	});
}

/** A mask of stone with horns, whose eyes are lit. */
function drawMask(): Sketch {
	return drawFace().each((x, y) => {
		let off = Math.abs(x - 15.5);
		let horn = 6 + Math.sin(((28 - y) / 14) * 1.7) * 7;
		if (y > 14 && y < 28) {
			let thick = 0.8 + ((y - 14) / 14) * 2.4;
			if (Math.abs(off - horn) < thick) return x < 16 ? "T" : "U";
			if (Math.abs(off - horn) < thick + 1.2) return "0";
		}
		let half = y < 34 ? 9.5 : 9.5 - (y - 34) * 0.52;
		if (y < 25 || y > 48 || off > half) return null;
		if (off > half - 1 || y === 25 || y === 48) return "0";
		if (Math.abs(y - (35 - (off - 2) * 0.35)) < 1.7 && off > 2 && off < 7) return "2";
		if (y > 40 && y < 43 && off < 4) return "0";
		if (off < 1.6 && y < 40) return "q";
		return x < 16 ? "p" : "u";
	});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance > 13) return distance === 14 ? "0" : "U";
		if (distance === 7 || (along + (distance > 7 ? 8 : 0)) % 16 === 0) return "0";
		return band(
			distance % 7,
			[
				[2, "G"],
				[5, "H"],
			],
			"I",
		);
	},
	trim: (distance, along) => {
		if (distance < 1 || distance === 9) return "0";
		if (distance > 9) return null;
		if (distance < 3) return "U";
		if (distance === 3 || along % 16 === 0) return "0";
		return distance < 6 ? "G" : "H";
	},
	dimmed: { G: "H", H: "I", I: "J", U: "V" },
	jamb: (across, y) => {
		if (across > 13 || y < 2) return null;
		if (across === 0 || across === 13 || y === 2 || y === 63) return "0";
		if (y < 9) return y === 8 ? "0" : "T";
		if (across === 4 || across === 9) return "0";
		return band(
			across,
			[
				[4, "T"],
				[9, "A"],
			],
			"D",
		);
	},
	beyond: "X",
};

/** The floor: slabs of ash cut clean, some with a stud of dark marble in the middle. */
function drawSlab(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0) return "d";
			if (lit === 0) return "f";
			if (shaded === 1) return "c";
			let off = Math.abs(x - 15.5) + Math.abs(y - 15.5);
			if (shape === "single" && tone === 1 && off < 6) return off > 4.6 ? "d" : "R";
			if (drift(x, y, salt) > 0.6) return "b";
			return tone === 1 ? "e" : "a";
		})
		.tile();
}

/** The carpet at a door, with a border of bone. */
function drawCarpet(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = isTurned ? x : y;
			let along = isTurned ? y : x;
			let edge = Math.min(across, 31 - across);
			if (edge === 0) return "0";
			if (edge < 3) return along % 8 < 4 ? "U" : "V";
			return edge === 3 || along % 16 === 0 ? "W" : "R";
		})
		.tile();
}

/** Runes that burn on the wall, by where each one is. */
function drawRunes(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let rune: Grid = [
		"..r33r..",
		".r3223r.",
		"r32..23r",
		"r3....3r",
		"r322223r",
		".r3223r.",
		"..r22r..",
		"..r33r..",
		"...rr...",
	];
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(rune, x, y);
	return sketch.tile();
}

/** An obelisk of dark marble with a point of bone. */
function drawObelisk(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let off = Math.abs(x - 15.5);
		if (y > 51) {
			let half = y > 56 ? 14 : 12;
			if (off > half || y > 62) return null;
			if (off > half - 1 || y === 52 || y === 57 || y === 62) return "0";
			return y === 53 || y === 58 ? "A" : "C";
		}
		let half = y < 14 ? (y - 3) * 0.6 : 6.6 + (y - 14) * 0.08;
		if (off > half || y < 4) return null;
		if (off > half - 1.1 || y === 15) return "0";
		if (y < 15) return x < 16 ? "T" : "U";
		if (off < 1.4 && y > 24 && y < 42 && y % 6 < 4) return "3";
		if (x < 13) return "A";
		return x < 19 ? "B" : "D";
	});
}

/** The dark past the walls, with the light of a window here and there. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let within = insideArch(x, y * 2 - index * 3);
			if (within < 0) return "X";
			return within < 2 ? "Y" : "Z";
		})
		.tile();
}

/** A glyph carved in the floor: an eye with a horn at each side, inside a ring. */
function drawGlyph(isLit: boolean): Grid {
	let [line, heart] = isLit ? ["2", "1"] : ["r", "3"];
	return new Sketch()
		.each((x, y) => {
			let [across, down] = [x - 15.5, y - 15.5];
			let far = Math.hypot(across, down);
			if (Math.abs(far - 12.5) < 1.1) return line;
			if (Math.abs(far - 12.5) < 2.1) return "d";
			if (far > 11) return null;
			let lid = Math.abs(Math.hypot(across, Math.abs(down) + 6) - 9.5);
			if (far < 2.4) return heart;
			if (lid < 1) return line;
			let horn = Math.abs(Math.abs(across) - 4 - (down + 9) * 0.3);
			return down < -5 && down > -10 && horn < 1 ? line : null;
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let tooth: Grid = [".00..", "0TU0.", ".0TU0", "..00."];
	let shard: Grid = ["..0..", ".0A0.", "0ABD0", ".000."];
	let ember: Grid = [".00.", "0r30", ".00."];
	return {
		...nameSlabs(drawSlab),
		"step-v": drawCarpet(false),
		"step-h": drawCarpet(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "d", b: "f" })),
		),
		...nameMarks("moss", [
			drawScatter([
				[ember, 5, 6],
				[ember, 11, 12],
			]),
			drawScatter([
				[tooth, 18, 18],
				[ember, 12, 24],
			]),
			drawScatter([
				[ember, 7, 25],
				[shard, 21, 22],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[shard, 8, 9],
				[tooth, 21, 18],
			]),
			drawScatter([[shard, 18, 9]]),
			drawScatter([[tooth, 11, 16]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawArch(false)),
		...halves("face-3", drawArch(true)),
		...halves("post", drawPost()),
		...halves("niche", drawMask()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawRunes([
			[4, 10],
			[19, 10],
		]),
		"vein-1": drawRunes([[12, 9]]),
		"vein-2": drawRunes([
			[6, 15],
			[18, 5],
		]),
		...halves("pillar", drawObelisk()),
		glyph: drawGlyph(false),
		"glyph-lit": drawGlyph(true),
	};
}

/** Its colors: red marble, slabs the gray of cold ash, old bone and a fire that leans to pink. */
const PALETTE: Palette = {
	...SHADES,
	0: "#180810",
	1: "#fff0c0",
	2: "#ffa058",
	3: "#f04038",
	r: "#a82030",
	a: "#46404e",
	b: "#504a5a",
	c: "#3a3444",
	d: "#241e2c",
	e: "#3e3846",
	f: "#6c6476",
	p: "#a89ca0",
	q: "#8a7c84",
	u: "#685c68",
	A: "#d85058",
	B: "#b83a4c",
	C: "#902840",
	D: "#64182c",
	E: "#401020",
	G: "#b03c4c",
	H: "#802438",
	I: "#581a2c",
	J: "#3c1222",
	R: "#6c1830",
	W: "#481024",
	T: "#f4e4c4",
	U: "#c0a48c",
	V: "#846c64",
	X: "#14080e",
	Y: "#2c1018",
	Z: "#300c18",
};

/** Its doors: two leaves of dark marble, each with half of a great eye of bone. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let from = x < 32 ? 31 - x : x - 32;
		if (from === 0) return "0";
		let down = Math.abs(y - 32);
		let lid = Math.hypot(from, down + 10);
		if (Math.hypot(from, y - 32) < 5) return from < 2 ? "0" : "k";
		if (lid < 21 && lid > 19) return x < 32 ? "w" : "i";
		if (lid < 22 && lid > 18) return "0";
		if (from > 26 || y < 5 || y > 58) return from === 27 || y === 5 || y === 58 ? "0" : "i";
		return band(
			from,
			[
				[4, "h"],
				[20, "m"],
			],
			"d",
		);
	},
	colors: {
		0: "#180810",
		h: "#b03448",
		m: "#842036",
		d: "#5c1628",
		i: "#c0a48c",
		k: "#f04038",
		w: "#f4e4c4",
	},
};

/** The look of the Gate of Demons. */
export const GATE_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#360e19", strength: 0.93 },
			vein: {
				reach: [
					[20, 1],
					[28, 0.62],
					[38, 0.32],
					[50, 0.14],
				],
				tint: "#ff3858",
				rings: [
					[10, 0.3],
					[20, 0.16],
					[34, 0.08],
				],
				pace: 0.25,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
