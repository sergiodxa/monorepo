/**
 * The forge of the deep: walls of bronze plates bolted over black brick, a floor of iron and basalt,
 * and molten metal that shows through every crack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { CRACKS } from "../tiles/marks";
import { familyOf, join } from "../tileset";

import type { Stratum } from "./stratum";
import type { SlabShape } from "./texture";
import type { Skin } from "./walls";

import {
	drawPatch,
	drawScatter,
	edgesOf,
	nameMarks,
	nameSlabs,
	rekey,
	SHADES,
	SHADOWS,
} from "./texture";
import { drawWalls, halves } from "./walls";

/** A bolt's head. */
const BOLT: Grid = [".TA.", "TAB0", "ABD0", ".00."];

/** Black brick, eight pixels a row. */
function brickAt(x: number, y: number): string {
	let row = y >> 3;
	let across = (x + (row % 2) * 8) % 16;
	if (y % 8 === 7 || across === 15) return "0";
	if (y % 8 === 0 || across === 0) return "k";
	return grain(x >> 1, y, 100) < 0.12 ? "l" : "q";
}

/** The far wall: brick on top with a pipe across it, and a plate of bronze under it. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 3) return "0";
			if (y < 5) return "E";
			if (y < 22) return brickAt(x, y);
			if (y === 22 || y === 63) return "0";
			if (y > 57)
				return band(
					y,
					[
						[59, "l"],
						[62, "k"],
					],
					"0",
				);
			let side = Math.min(x, 31 - x);
			if (side === 0) return "0";
			if (y === 23 || x === 1) return "T";
			if (y === 24 || x === 2) return "A";
			if (y > 55 || x === 30) return "E";
			if (y > 53 || x === 29) return "D";
			let sheen = (x + y * 0.7 + salt * 7) % 26;
			let chance = grain(x >> 2, y >> 1, salt + 101);
			if (chance < 0.07) return "D";
			return sheen < 5 ? "B" : "C";
		})
		.fill(0, 9, TILE, 8, "0")
		.fill(0, 10, TILE, 1, "T")
		.fill(0, 11, TILE, 2, "A")
		.fill(0, 13, TILE, 2, "C")
		.fill(0, 15, TILE, 1, "E")
		.fill(13, 8, 7, 10, "0")
		.fill(14, 9, 5, 2, "T")
		.fill(14, 11, 5, 3, "B")
		.fill(14, 14, 5, 3, "D")
		.stamp(BOLT, 4, 26)
		.stamp(BOLT, 24, 26)
		.stamp(BOLT, 4, 49)
		.stamp(BOLT, 24, 49);
}

/** A grate in the plate, with the fire of the deep behind it. */
function drawGrate(sketch: Sketch): Sketch {
	return sketch.each((x, y) => {
		if (x < 8 || x > 23 || y < 32 || y > 48) return null;
		if (x === 8 || x === 23 || y === 32 || y === 48) return "0";
		if (x % 5 === 3) return "E";
		let heat = (48 - y) / 16 + grain(x, y >> 1, 102) * 0.25;
		return band(
			heat,
			[
				[0.25, "2"],
				[0.55, "3"],
				[0.85, "r"],
			],
			"0",
		);
	});
}

/** A great pipe that goes down into the floor, held by two rings. */
function drawPost(): Sketch {
	let keys = "0TTABBBCCCCCCDDDDEE0";
	let sketch = drawFace().each((x, y) => (y < 4 || y > 62 ? null : (keys[x - 6] ?? null)));
	for (let top of [6, 32, 54]) {
		sketch
			.fill(3, top, 26, 9, "0")
			.fill(4, top + 1, 24, 2, "T")
			.fill(4, top + 3, 24, 3, "B")
			.fill(4, top + 6, 24, 2, "D")
			.stamp(BOLT, 6, top + 3)
			.stamp(BOLT, 22, top + 3);
	}
	return sketch;
}

/** The mask of a giant in the wall, with fire behind its eyes and its mouth. */
function drawMask(): Sketch {
	return drawFace()
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			let half = y < 30 ? Math.sqrt(Math.max(0, 1 - ((30 - y) / 11) ** 2)) * 13 : 13 - (y - 30) / 5;
			if (y < 20 || y > 54 || across > half) return null;
			if (across > half - 1 || y === 20 || y === 54) return "0";
			if (y > 43 && y < 51 && across < 6)
				return x % 3 === 0
					? "0"
					: band(
							y,
							[
								[46, "r"],
								[49, "3"],
							],
							"2",
						);
			if (across > 2.5 && across < 8.6 && y > 31 && y < 37 - (across - 2) * 0.2) {
				if (y === 32) return "0";
				return y < 34 ? "3" : "2";
			}
			if (across > 1.5 && across < 9.6 && y > 28 && y < 32) return y === 29 ? "T" : "D";
			if (across < 1.6 && y > 30 && y < 41) return x < 16 ? "T" : "D";
			return band(
				(x - 15.5) / half,
				[
					[-0.72, "T"],
					[-0.2, "B"],
					[0.5, "C"],
				],
				"D",
			);
		})
		.stamp(BOLT, 13, 22);
}

const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (along === 31) return "0";
		if (distance === 5) return "0";
		if (distance < 5) return "0lkkl"[distance]!;
		if (along === 0 || distance === 6) return "G";
		if (along === 30 || distance > 14) return "I";
		let bolt = Math.hypot(distance - 10.5, (along % 16) - 7.5);
		if (bolt < 1.6) return along % 16 < 8 ? "T" : "J";
		return "H";
	},
	trim: (distance) => (distance < 0 ? "0" : ("0TUUVV0k0"[distance] ?? null)),
	dimmed: { G: "H", H: "I", I: "J", T: "G" },
	jamb: (across, y) => {
		if (across > 14 || y < 2) return null;
		if (across === 0 || across === 14 || y === 2 || y === 63) return "0";
		if (y % 20 === 2) return "0";
		if (y % 20 === 3) return "T";
		if (y % 20 === 1) return "E";
		return band(
			across,
			[
				[2, "T"],
				[5, "U"],
				[10, "V"],
			],
			"D",
		);
	},
	beyond: "X",
};

/** The floor: slabs of basalt, and plates of iron with a raised pattern that a boot can hold on to. */
function drawPlate(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	let isIron = tone === 1 && shape !== "single";
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0) return "d";
			if (shaded === 1) return isIron ? "c" : "d";
			if (lit === 0) return isIron ? "f" : "b";
			let chance = grain(x, y, salt + 103);
			if (!isIron) {
				let patch = grain(x >> 2, y >> 1, salt + 104);
				if (chance > 0.985) return "b";
				if (patch < 0.12) return "c";
				return patch > 0.9 ? "e" : "a";
			}
			let edge = Math.min(lit, shaded);
			if (edge === 4) return "c";
			if (edge < 4) return "i";
			let [across, down] = [x % 8, y % 8];
			let isUp = ((x >> 3) + (y >> 3)) % 2 === 0;
			let off = isUp ? across - (7 - down) : across - down;
			if (Math.abs(off) < 1 && across > 1 && across < 6) return "f";
			if (off === 1 && across > 1 && across < 7) return "c";
			return "i";
		})
		.tile();
}

/** Two steps of iron, each with a worn edge. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x % 16] : [x, y % 16];
			let key = "fbiiiiiiiiiicdd0"[across]!;
			let isHole = key === "i" && along % 6 < 3 && across > 3 && across < 10 && across !== 6;
			return isHole ? "0" : key;
		})
		.tile();
}

const NUT: Grid = [".oo.", "oTBo", "oB0D", ".oDo"];
const SLAG: Grid = ["..ooo..", ".okklo.", "okkllqo", "olqqqqo", ".ooooo."];
const COAL: Grid = [".oo.", "olko", "oq3o", ".oo."];

/** Molten metal that runs down a wall from a crack, by the column it runs in. */
function drawMelt(paths: ReadonlyArray<readonly [x: number, top: number, foot: number]>): Grid {
	let sketch = new Sketch();
	for (let [at, top, foot] of paths) {
		sketch.each((x, y) => {
			if (y < top - 2 || y > foot + 2) return null;
			let middle = at + Math.sin(y * 0.7 + at) * 1.3 + Math.sin(y * 0.23) * 2;
			let drop = Math.max(0, 1 - Math.abs(y - foot + 1) / 3) * 1.6;
			let start = Math.max(0, 1 - Math.abs(y - top) / 5) * 2.4;
			let half = 1.3 + drop + start;
			if (y < top) half -= (top - y) * 1.2;
			if (y > foot) half -= (y - foot) * 0.9;
			let off = Math.abs(x - middle);
			if (half <= 0 || off > half + 1.4) return null;
			if (off > half) return off > half + 0.8 ? "0" : "r";
			if (off > half * 0.62) return "3";
			return off > half * 0.3 ? "2" : "1";
		});
	}
	return sketch.tile();
}

/** A stack of iron rings that holds the roof, with heat in its joints. */
function drawPillar(): Sketch {
	let keys = "0TAABBCCCCCCCDDDEE0";
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		if (y < 24 || y > 54) return null;
		let key = keys[x - 7];
		if (key === undefined) return null;
		let line = (y - 24) % 11;
		if (key !== "0" && line === 10) return Math.abs(x - 15.5) < 6 ? "3" : "r";
		if (key !== "0" && line === 9) return "0";
		return key !== "0" && line === 0 ? "T" : key;
	});
	let block = (top: number, height: number, rise: number) =>
		sketch
			.fill(1, top, 30, height, "0")
			.fill(0, top + 1, TILE, height - 2, "0")
			.fill(1, top + 1, 30, rise, "B")
			.fill(1, top + 1, 30, 1, "T")
			.fill(1, top + 1, 1, height - 2, "T")
			.fill(1, top + 1 + rise, 30, 1, "0")
			.fill(1, top + 2 + rise, 30, height - 3 - rise, "D")
			.fill(1, top + 2 + rise, 4, height - 3 - rise, "B")
			.fill(26, top + 2 + rise, 5, height - 3 - rise, "E");
	block(5, 21, 12);
	sketch.fill(6, 9, 20, 8, "0").fill(7, 10, 18, 6, "k").fill(7, 10, 18, 1, "l");
	for (let x of [2, 26]) sketch.stamp(BOLT, x, 7).stamp(BOLT, x, 14).stamp(BOLT, x, 20);
	block(51, 13, 3);
	for (let x of [3, 14, 25]) sketch.stamp(BOLT, x, 57);
	return sketch;
}

/** The dark past the walls, with the outline of a few beams. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 105) > 0.993 ? "Y" : "X";
			let across = (index === 2 ? x : y) - 12;
			if (across < 0 || across > 7) return "X";
			let along = index === 2 ? y : x;
			if (along < 3 || along > 28) return "X";
			if (across === 0) return "Y";
			if (across === 7) return "Z";
			return along % 9 === 4 && across === 3 ? "Y" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawPlate),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "r", b: "0" })),
		),
		...nameMarks("moss", [
			drawPatch(
				[
					[9, 8, 8, 4],
					[16, 11, 7, 4],
				],
				"c0d",
				21,
			),
			drawScatter([
				[SLAG, 7, 18],
				[COAL, 16, 21],
				[COAL, 5, 25],
			]),
			drawPatch(
				[
					[12, 26, 10, 4],
					[22, 24, 6, 3],
				],
				"cd0",
				23,
			),
		]),
		...nameMarks("chips", [
			drawScatter([
				[NUT, 8, 9],
				[COAL, 20, 18],
			]),
			drawScatter([
				[SLAG, 17, 9],
				[NUT, 7, 23],
			]),
			drawScatter([
				[NUT, 22, 7],
				[NUT, 11, 17],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace()),
		...halves("face-1", drawGrate(drawFace(1))),
		...halves(
			"face-2",
			drawFace(2).stamp(rekey(CRACKS[2]!, { d: "0", b: "A" }).slice(0, 26), 2, 27),
		),
		...halves(
			"face-3",
			drawFace(3).each((x, y) => {
				let far = Math.hypot(x - 15.5, y - 39);
				if (far > 9) return null;
				if (far > 8 || far < 1.2) return "0";
				if (far > 6) return x + y < 54 ? "T" : "D";
				let needle = Math.abs((x - 15.5) * 0.7 + (y - 39)) < 0.9 && x > 14;
				if (needle) return "3";
				return far > 4.6 && (x + y) % 3 === 0 ? "0" : "u";
			}),
		),
		...halves("post", drawPost()),
		...halves("niche", drawMask()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": drawBeyond(3),
		"vein-0": drawMelt([
			[12, 5, 26],
			[21, 10, 20],
		]),
		"vein-1": drawMelt([
			[17, 4, 28],
			[8, 14, 24],
		]),
		"vein-2": drawMelt([
			[20, 6, 24],
			[10, 8, 29],
		]),
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: bronze on the walls and cold black iron under foot. */
const PALETTE: Palette = {
	...SHADES,
	0: "#120e14",
	1: "#fff6c8",
	2: "#ffc848",
	3: "#f4782c",
	r: "#a43424",
	a: "#3d3a45",
	b: "#5a5561",
	c: "#2c2a34",
	d: "#1b1921",
	e: "#46424d",
	f: "#77727f",
	i: "#494854",
	k: "#4c4450",
	l: "#383240",
	q: "#2a2530",
	A: "#e4a86a",
	B: "#be7e4c",
	C: "#9a6040",
	D: "#724438",
	E: "#4a2c2c",
	G: "#b0764a",
	H: "#885440",
	I: "#623c34",
	J: "#402829",
	T: "#ffdc98",
	U: "#cc8c54",
	V: "#885440",
	X: "#1c1519",
	Y: "#2e2226",
	Z: "#120d10",
	o: "#120e14",
	u: "#efe0c0",
};

/** The forge of the deep. */
export function createForge(): Stratum {
	return {
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#33120e", strength: 0.93 },
			vein: {
				reach: [
					[26, 1],
					[34, 0.7],
					[42, 0.42],
					[52, 0.18],
				],
				tint: "#ff8030",
				rings: [
					[10, 0.3],
					[20, 0.18],
					[34, 0.09],
				],
				pace: 0.5,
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
	};
}
