/**
 * The Rivers of Lava: walls of basalt that cooled in columns, a floor of black crust with fire in its seams, bridges of
 * cut stone at the doors, and the cracks its jets come out of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { SlabShape } from "../../strata/texture";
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
	rekey,
	SHADES,
	SHADOWS,
} from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

/** Where each column of basalt begins across a tile, and where the last one ends. */
const COLUMNS = [0, 7, 16, 24, 32] as const;

/** The key of a wall of columns at a place: each lit on its left side, and cut across at heights of its own. */
function basaltAt(x: number, y: number, salt: number): string {
	let index = COLUMNS.findIndex((from, at) => x >= from && x < COLUMNS[at + 1]!);
	let [from, to] = [COLUMNS[index]!, COLUMNS[index + 1]!];
	let within = x - from;
	let wide = to - from;
	let isEdge = index === 0 || index === 3;
	let long = 13 + Math.floor(grain(index, 1, isEdge ? 200 : 200 + salt) * 9);
	let cut = (y + Math.floor(grain(index, 2, isEdge ? 201 : 201 + salt) * 20)) % long;
	if (within === wide - 1 || cut === 0) return "0";
	if (cut === 1) return within < wide - 3 ? "A" : "B";
	if (within === 0) return "A";
	let chip = grain(x, y >> 2, 202 + (isEdge ? 0 : salt));
	if (within < 3) return chip < 0.2 ? "C" : "B";
	if (within > wide - 4) return chip > 0.9 ? "D" : "E";
	return chip < 0.14 ? "D" : "C";
}

/** The far wall: columns broken off at different heights over the dark, and the glow of the lava at their foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let index = COLUMNS.findIndex((from, at) => x >= from && x < COLUMNS[at + 1]!);
		let top = [4, 9, 5, 4][index]!;
		if (y < top) return "0";
		if (y === top) return "0";
		if (y < top + 4) return y === top + 1 ? "T" : "A";
		if (y === top + 4) return "0";
		if (y === 63) return "0";
		if (y > 59) return grain(x >> 1, y, 203) > 0.45 ? "3" : "r";
		if (y > 56) return grain(x, y, 204) > 0.6 ? "r" : "E";
		return basaltAt(x, y, salt);
	});
}

/** A fall of lava between the columns, which lights what it touches. */
function drawFall(): Sketch {
	return drawFace().each((x, y) => {
		if (y < 12 || y > 62) return null;
		let half = 4.2 + Math.sin(y * 0.3) * 0.8 + Math.max(0, y - 54) * 0.7;
		let off = Math.abs(x - 15.5 - Math.sin(y * 0.16) * 1.2);
		if (off > half + 2) return null;
		if (off > half + 1) return "0";
		if (off > half) return "r";
		if (y < 14) return "0";
		let thread = grain(Math.floor(x), y >> 3, 205);
		if (off > half * 0.7) return "3";
		return thread > 0.62 ? "1" : "2";
	});
}

/** A great column that stands out of the wall, whole from the floor to the dark. */
function drawPost(): Sketch {
	let keys = "0TAABBCCCCCDDDEEE0";
	return drawFace()
		.each((x, y) => {
			let key = keys[x - 7];
			if (key === undefined || y < 2 || y > 62) return null;
			let cut = (y + (x > 18 ? 3 : 0)) % 19;
			if (cut === 0 && key !== "0") return "0";
			return cut === 1 && key !== "0" ? "A" : key;
		})
		.fill(5, 56, 22, 7, "0")
		.fill(6, 57, 20, 2, "A")
		.fill(6, 59, 20, 3, "D");
}

/** A hollow in the columns with something old and carved in it: a serpent that bites its tail. */
function drawNiche(): Sketch {
	return drawFace().each((x, y) => {
		let far = Math.hypot((x - 15.5) / 11, (y - 35) / 13);
		if (far > 1.12) return null;
		if (far > 1) return "0";
		let ring = Math.hypot(x - 15.5, y - 35);
		if (Math.abs(ring - 7.4) < 1.8) {
			let isHead = x > 18 && y < 32;
			if (isHead && Math.hypot(x - 20, y - 30) < 1) return "2";
			if (ring < 7) return "D";
			return y < 35 ? "A" : "B";
		}
		return ring < 3 ? "r" : "Z";
	});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0) return "0";
		if (distance === 17) return "0";
		let row = (along + (distance > 9 ? 5 : 0)) % 11;
		if (row === 0 || distance === 9) return "0";
		if (row === 1) return "G";
		return row > 8 ? "I" : "H";
	},
	trim: (distance, along) => {
		if (distance < 1 || distance === 8) return "0";
		if (distance > 8) return null;
		let isCut = (along + (distance > 4 ? 6 : 0)) % 13 === 0;
		if (isCut) return "0";
		return band(
			distance,
			[
				[2, "G"],
				[5, "H"],
			],
			"I",
		);
	},
	dimmed: { G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		if (across > 13 || y < 2) return null;
		if (across === 0 || across === 13 || y === 2 || y === 63) return "0";
		if ((y + 4) % 15 === 0) return "0";
		if ((y + 4) % 15 === 1) return "p";
		return band(
			across,
			[
				[3, "p"],
				[9, "q"],
			],
			"u",
		);
	},
	beyond: "X",
};

/** The floor: a crust in plates that do not match, some with fire still showing in their seams. */
function drawCrust(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	let isHot = tone === 1 && shape !== "single" && salt % 4 === 0;
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let bite = Math.floor(grain(x >> 2, y >> 2, salt + 210) * 3);
			if (shaded <= bite >> 1) return "d";
			if (lit <= bite >> 1) return "d";
			if (lit === (bite >> 1) + 1) return "f";
			let ropes = Math.sin((x + drift(x, y, salt) * 22) * 0.36 + y * 0.12);
			let chance = grain(x, y, salt + 211);
			if (chance > 0.988) return "b";
			if (ropes > 0.93) return "b";
			if (ropes < -0.86) return "c";
			return drift(x, y, salt + 3) > 0.62 ? "e" : "a";
		})
		.each((x, y) => {
			if (!isHot) return null;
			let [along, across] = salt % 8 === 0 ? [x, y] : [y, x];
			let line = 16 + Math.sin(along * 0.28 + salt) * 4 + Math.sin(along * 0.9 + salt * 2) * 1.6;
			let off = Math.abs(across - line);
			let far = Math.abs(along - 16) / 11;
			if (far > 1) return null;
			if (off < 0.9 - far * 0.5) return "r";
			return off < 1.9 - far ? "d" : null;
		})
		.tile();
}

/** The slabs of a bridge, cut and fitted, with a rim on each side. */
function drawBridge(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			let row = across >> 3;
			let within = across % 8;
			let joint = (along + (row % 2) * 8) % 16;
			if (within === 7 || joint === 15) return "d";
			if (within === 0 || joint === 0) return "p";
			return grain(x >> 1, y >> 1, 212) < 0.14 ? "u" : "q";
		})
		.tile();
}

/** A wound in the wall that lava runs out of, thick at its top. */
function drawWound(paths: ReadonlyArray<readonly [x: number, top: number, foot: number]>): Grid {
	return new Sketch()
		.each((x, y) => {
			let far = Math.min(
				...paths.map(([at, top, foot]) => {
					if (y < top || y > foot) return Infinity;
					let share = (y - top) / (foot - top);
					let middle = at + Math.sin(y * 0.5 + at) * 1.4;
					return Math.abs(x - middle) / (1.2 + (1 - share) * 2.6);
				}),
			);
			if (far > 1.9) return null;
			if (far > 1.4) return "0";
			if (far > 1) return "r";
			return far > 0.5 ? "3" : "2";
		})
		.tile();
}

/** A stump of basalt in the middle of a room: seven columns that hold each other up. */
function drawStump(): Sketch {
	let sketch = new Sketch(TILE * 2);
	for (let [left, wide, top] of [
		[9, 9, 8],
		[17, 8, 14],
		[2, 8, 19],
		[24, 7, 24],
		[8, 9, 28],
		[16, 9, 33],
	] as const) {
		sketch
			.fill(left, top, wide, 60 - top, "0")
			.fill(left + 1, top + 1, wide - 2, 5, "A")
			.fill(left + 1, top + 1, wide - 2, 1, "T")
			.fill(left + 1, top + 6, wide - 2, 1, "0")
			.fill(left + 1, top + 7, 2, 52 - top, "B")
			.fill(left + 3, top + 7, wide - 6, 52 - top, "C")
			.fill(left + wide - 3, top + 7, 2, 52 - top, "E");
	}
	return sketch.each((x, y) => {
		if (y < 55 || y > 62) return null;
		let off = Math.hypot((x - 15.5) / 15.5, (y - 57) / 5.4);
		if (off > 1) return null;
		if (off > 0.86) return "0";
		return grain(x >> 1, y, 213) > 0.5 ? "r" : "D";
	});
}

/** The dark past the walls, where some of the rivers go on. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 214) > 0.993 ? "Y" : "X";
			let river = 16 + Math.sin((x / TILE) * Math.PI * 2 + index) * 4;
			let off = Math.abs(y - river);
			if (off < 0.8) return "R";
			return off < 2 ? "Z" : "X";
		})
		.tile();
}

/** A crack in the floor that a jet comes out of: broken plates around a mouth with light at its bottom. */
function drawVent(): Grid {
	return new Sketch()
		.each((x, y) => {
			let [across, down] = [(x - 15.5) / 12, (y - 16) / 9];
			let angle = Math.atan2(down, across);
			let far = Math.hypot(across, down) + Math.sin(angle * 5 + 1) * 0.13;
			if (far < 0.34) return "3";
			if (far < 0.5) return "r";
			if (far < 0.7) return "0";
			if (far < 1) return down < 0 ? "c" : "f";
			let isRay = Math.abs(Math.sin(angle * 2.5 + 0.6)) < 0.16;
			if (far < 1.32 && isRay) return "r";
			return far < 1.12 ? "d" : null;
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let cinder: Grid = [".00.", "0cb0", "0r30", ".00."];
	let shard: Grid = ["..0..", ".0A0.", "0ABE0", "0BE0.", ".00.."];
	return {
		...nameSlabs(drawCrust),
		"step-v": drawBridge(false),
		"step-h": drawBridge(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "r", b: "d" })),
		),
		...nameMarks("moss", [
			drawScatter([
				[cinder, 5, 6],
				[cinder, 10, 11],
				[shard, 4, 14],
			]),
			drawScatter([
				[shard, 18, 18],
				[cinder, 13, 23],
			]),
			drawScatter([
				[cinder, 7, 25],
				[shard, 13, 25],
				[cinder, 23, 24],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[shard, 8, 9],
				[cinder, 21, 18],
			]),
			drawScatter([
				[cinder, 18, 9],
				[shard, 7, 21],
			]),
			drawScatter([
				[cinder, 11, 16],
				[cinder, 22, 7],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFall()),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawWound([
			[11, 5, 25],
			[21, 11, 21],
		]),
		"vein-1": drawWound([
			[18, 4, 28],
			[9, 12, 22],
		]),
		"vein-2": drawWound([
			[14, 6, 22],
			[22, 9, 29],
		]),
		...halves("pillar", drawStump()),
		vent: drawVent(),
	};
}

/** Its colors: basalt between gray and violet, a crust almost black, and every tone of fire. */
const PALETTE: Palette = {
	...SHADES,
	0: "#0e0a12",
	1: "#fff8c8",
	2: "#ffc040",
	3: "#f8702c",
	r: "#c03820",
	R: "#6c2018",
	a: "#28222e",
	b: "#3c3444",
	c: "#1e1924",
	d: "#100c14",
	e: "#302836",
	f: "#4c4254",
	p: "#9c8c94",
	q: "#70626e",
	u: "#5a4e5c",
	A: "#b0a0b0",
	B: "#8c7c90",
	C: "#6e6076",
	D: "#54485e",
	E: "#3c3246",
	G: "#847488",
	H: "#605268",
	I: "#463a50",
	J: "#302838",
	T: "#d8c8d0",
	X: "#140e16",
	Y: "#2c2030",
	Z: "#2a1218",
};

/** The look of the Rivers of Lava. */
export const RIVERS_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#380f0d", strength: 0.93 },
			vein: {
				reach: [
					[24, 1],
					[32, 0.7],
					[40, 0.4],
					[50, 0.18],
				],
				tint: "#ff6828",
				rings: [
					[10, 0.3],
					[20, 0.18],
					[34, 0.09],
				],
				pace: 0.4,
			},
			floor: {
				reach: [
					[16, 1],
					[26, 0.62],
					[38, 0.3],
					[50, 0.12],
				],
				tint: "#ff5a20",
				rings: [
					[14, 0.16],
					[28, 0.1],
					[44, 0.05],
				],
				pace: 0.35,
			},
		},
	}),
};
