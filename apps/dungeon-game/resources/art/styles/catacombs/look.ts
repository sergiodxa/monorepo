/**
 * The Catacombs: walls of long bones and skulls laid in rows between courses of old stone, a floor of worn slabs, and
 * candles stuck on the skulls. The slabs that wake the bones have one carved on them.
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

/** A skull that looks out of the wall. */
const SKULL: Grid = [
	"..000000..",
	".0AAAAAB0.",
	"0AAAAAABB0",
	"0AAAABBBC0",
	"0A00BB00C0",
	"0A00BB00C0",
	"0AABB0BCC0",
	".0ABBBBC0.",
	"..0A0B0C0.",
	"..000000..",
];

/** The ends of long bones laid one on another, as small rounds with a dark middle. */
function boneEndAt(x: number, y: number, salt: number): string {
	let row = Math.floor(y / 7);
	let [along, down] = [(x + (row % 2) * 4) % 8, y % 7];
	let far = Math.hypot(along - 3.5, down - 3);
	if (far > 3.6) return "0";
	if (far < 1.2) return "E";
	if (far > 2.7 && along + down > 6) return "D";
	return grain(x >> 3, row, salt) > 0.7 ? "C" : "B";
}

/** The far wall: a course of stone, a row of skulls, the ends of bones, and a step of stone. */
function drawFace(salt = 0): Sketch {
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		if (y === 0 || y === 12 || y === 27 || y === 54 || y === 63) return "0";
		if (y < 12) {
			if ((x + 8) % 16 === 15) return "0";
			if (y === 1) return "T";
			return y > 9 ? "V" : "U";
		}
		if (y < 27) return "Z";
		if (y < 54) return boneEndAt(x, y - 27, x < 4 || x > 27 ? 0 : salt);
		if (y === 55) return "T";
		return y > 60 ? "V" : "U";
	});
	for (let index = 0; index < 3; index++) {
		if (grain(index, salt, 30) < 0.16) continue;
		sketch.stamp(SKULL, 1 + index * 10, 16);
	}
	return sketch;
}

/** A half column of stone with a skull on its shelf. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			let isWide = y < 10 || y > 52;
			let half = isWide ? 9 : 6;
			let across = x - 15.5;
			if (y < 2 || y > 62 || Math.abs(across) > half + 1) return null;
			if (Math.abs(across) > half || y === 10 || y === 52 || y === 2 || y === 62) return "0";
			return across < -half * 0.4 ? "T" : band(across, [[half * 0.4, "U"]], "V");
		})
		.fill(8, 40, 16, 1, "0")
		.fill(8, 41, 16, 2, "T")
		.fill(8, 43, 16, 1, "0")
		.stamp(SKULL, 11, 30);
}

/** Somebody who sleeps on a shelf of the wall, wrapped in cloth. */
function drawShelf(): Sketch {
	return drawFace()
		.each((x, y) => {
			let top = 22 + Math.max(0, Math.abs(x - 15.5) - 9) * 1.2;
			if (x < 2 || x > 29 || y < top || y > 50) return null;
			if (x < 4 || x > 27 || y < top + 2 || y > 48) return y > 48 ? "T" : "0";
			return "Z";
		})
		.each((x, y) => {
			let far = Math.hypot((x - 17) / 10.4, (y - 45) / 5);
			if (far > 1 || y > 48) return null;
			if (far > 0.84) return "0";
			return (x + y) % 5 === 0 ? "D" : band(y, [[44, "A"]], "B");
		})
		.stamp(SKULL.slice(0, 8), 4, 40);
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 4) return ["0", "T", "U", "V"][distance]!;
		if (distance === 4) return "0";
		let row = along % 8;
		if (row === 7) return "0";
		if (distance < 7) return "G";
		if (row > 4 || distance > 14) return "J";
		return row < 2 ? "H" : "I";
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 3) return distance === 1 ? "T" : "U";
		if (along % 16 === 15) return "0";
		return distance > 6 ? "V" : "U";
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

/** The floor: slabs worn hollow in the middle, with a lit edge. */
function drawSlab(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (lit === 0 || shaded === 0) return "d";
			if (lit === 1) return "f";
			if (shaded === 1) return "c";
			let worn = drift(x, y, salt);
			if (worn > 0.66) return tone === 1 ? "e" : "b";
			return tone === 1 ? "b" : "a";
		})
		.tile();
}

/** The way through a door: a slab with the edge of a long bone set in it. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			if (across === 0) return "f";
			if (across === 15) return "d";
			return across === 7 || across === 8 ? "B" : "a";
		})
		.tile();
}

/** A candle and its flame. */
const CANDLE: Grid = [".1.", "121", "121", "232", ".3.", "www", "wwS", "wwS"];

/** Skulls on the wall with a candle on each, by where the candle stands. */
function drawCandles(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(CANDLE, x + 3, y).stamp(SKULL, x, y + 8);
	return sketch.tile();
}

/** A pillar of bones between two rings of stone. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let isStone = y < 12 || y > 50;
			let half = isStone ? 11 : 8.4;
			let across = x - 15.5;
			if (y < 2 || y > 62 || Math.abs(across) > half + 1) return null;
			if (Math.abs(across) > half || y === 2 || y === 62 || y === 11 || y === 51) return "0";
			if (isStone) return across < -4 ? "T" : band(across, [[4, "U"]], "V");
			return boneEndAt(x, y - 12, 4);
		})
		.stamp(SKULL, 11, 26);
}

/** The dark past the walls, with a skull barely in sight. */
function drawBeyond(index: number): Grid {
	let sketch = new Sketch().fill(0, 0, TILE, TILE, "X");
	if (index === 0) return sketch.tile();
	let faint = SKULL.map((row) => row.replaceAll("0", ".").replaceAll(/[A-C]/g, "Y"));
	return sketch.stamp(faint, index * 7, index * 6).tile();
}

/** A slab with a skull carved on it, waiting, or with its eyes lit as it wakes. */
function drawCarved(isAwake: boolean): Grid {
	let carved = SKULL.map((row) =>
		row.replaceAll("0", "d").replaceAll("A", "f").replaceAll("B", "e").replaceAll("C", "e"),
	);
	let sketch = new Sketch()
		.each((x, y) => {
			let far =
				Math.max(Math.abs(x - 15.5), Math.abs(y - 15.5)) +
				Math.min(Math.abs(x - 15.5), Math.abs(y - 15.5)) * 0.4;
			if (far > 16) return null;
			if (far > 15) return "0";
			if (far > 13.6) return x + y < 31 ? "f" : "d";
			return far > 12.6 ? "d" : "c";
		})
		.stamp(carved, 11, 11);
	if (isAwake)
		sketch
			.fill(13, 15, 2, 2, "2")
			.fill(17, 15, 2, 2, "2")
			.each((x, y) => (x === 13 && y === 15 ? "1" : null));
	return sketch.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let rib: Grid = ["AA...", ".AAB.", "...BB"];
	let knob: Grid = ["AB", "BC"];
	let wax: Grid = [".ww.", "wSSw", ".SS."];
	return {
		...nameSlabs(drawSlab),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[rib, 5, 6],
				[knob, 11, 9],
			]),
			drawScatter([
				[wax, 18, 19],
				[rib, 14, 24],
			]),
			drawScatter([
				[rib, 22, 25],
				[rib, 20, 21],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[knob, 7, 9],
				[rib, 21, 17],
			]),
			drawScatter([
				[rib, 19, 21],
				[knob, 8, 14],
			]),
			drawScatter([
				[wax, 11, 10],
				[knob, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawShelf()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawCandles([
			[1, 6],
			[11, 11],
			[21, 5],
		]),
		"vein-1": drawCandles([
			[4, 10],
			[17, 6],
		]),
		"vein-2": drawCandles([[11, 8]]),
		...halves("pillar", drawPillar()),
		"bone-slab": drawCarved(false),
		"bone-slab-awake": drawCarved(true),
	};
}

/** Its colors: ivory, old green stone and the warm light of candles. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffbd8",
	2: "#ffc04c",
	3: "#e8703c",
	a: "#38483f",
	b: "#42544a",
	c: "#2c3a38",
	d: "#18221f",
	e: "#50655a",
	f: "#6c8070",
	A: "#f4e8c4",
	B: "#d0bc90",
	C: "#a8906c",
	D: "#846c54",
	E: "#483c3c",
	G: "#a89878",
	H: "#8c7c64",
	I: "#6c6050",
	J: "#403a38",
	T: "#94a890",
	U: "#647866",
	V: "#40504a",
	X: "#0a1010",
	Y: "#1a2624",
	Z: "#1c1a20",
	S: "#c8b48c",
	w: "#fff4dc",
	y: "#ffc04c",
};

/** The look of the style. */
export const CATACOMBS_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#141b30", strength: 0.95 },
			vein: {
				reach: [
					[22, 1],
					[30, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#ffb458",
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
