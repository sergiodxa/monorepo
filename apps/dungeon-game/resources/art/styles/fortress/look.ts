/**
 * The Orc Fortress: palisades of sharpened logs on a footing of boulders, tied with iron bands and hung with red banners, over
 * a floor of beaten earth with planks at the doors.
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

/** How tall the point of each log of the palisade stands under the top of the wall, in pixels. */
const POINTS = [5, 9, 6, 11] as const;

/** Where the two iron bands go across the logs. */
const BANDS = [19, 41] as const;

/** Where the logs end and the boulders they stand on begin. */
const FOOTING = 51;

/** The key of a log at a pixel of its width, 8 in all, lit from the left. */
function logAt(within: number, y: number, salt: number): string {
	if (within === 7) return "0";
	if (within === 0) return "B";
	if (within < 3) return "A";
	let isKnot = grain(salt, y >> 3, 301) > 0.86 && y % 8 > 2 && y % 8 < 6;
	if (within === 4 && isKnot) return "E";
	return within < 5 ? "B" : "D";
}

/** The key of the boulders under the palisade. */
function boulderAt(x: number, y: number): string {
	let row = y < FOOTING + 7 ? 0 : 1;
	let within = (x + row * 8) % 16;
	let top = FOOTING + row * 7;
	if (y === top || within === 15 || y === 63) return "0";
	if (y === top + 1) return "p";
	return y > top + 4 || within > 11 ? "u" : "q";
}

/** The far wall: a row of sharpened logs held together by two bands of iron. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let index = x >> 3;
		let within = x % 8;
		if (y >= FOOTING) return boulderAt(x, y);
		let isEdge = index === 0 || index === 3;
		let top = POINTS[index]! + Math.round(Math.abs(within - 3) * 1.6);
		if (y < top) return "0";
		if (y < top + 2) return within < 4 ? "T" : "A";
		for (let from of BANDS) {
			if (y < from || y > from + 5) continue;
			if (y === from || y === from + 5) return "0";
			if (within === 3 && (y === from + 2 || y === from + 3)) return "w";
			return y === from + 1 ? "m" : "n";
		}
		return logAt(within, y, isEdge ? index : index + salt * 4);
	});
}

/** The palisade behind a red banner with two tusks on it. */
function drawBanner(): Sketch {
	return drawFace().each((x, y) => {
		let off = Math.abs(x - 15.5);
		let foot = 47 - Math.max(0, off - 2) * 0.9;
		if (y >= 11 && y <= 14 && off < 13) return y === 11 || y === 14 ? "0" : "T";
		if (off > 10 || y < 14 || y > foot + 1) return null;
		if (off > 9 || y > foot) return "0";
		let isTusk = y > 22 && y < 35 && Math.abs(off - (6 - (y - 22) * 0.24)) < 1.6 - (34 - y) * 0.05;
		if (isTusk) return "w";
		if (y > 31 && y < 36 && off < 4) return "R";
		return x > 20 || y > foot - 3 ? "Q" : "P";
	});
}

/** A single trunk as thick as two, with an iron ring around its head and its foot. */
function drawPost(): Sketch {
	let keys = "0TAAABBBBBDDDDEE0";
	return drawFace().each((x, y) => {
		let key = keys[x - 7];
		if (key === undefined || y < 1) return null;
		let isRing = (y > 8 && y < 16) || (y > 50 && y < 58);
		if (y === 1 || y === 63) return "0";
		if (key === "0") return key;
		if (!isRing) return y < 4 ? "T" : key;
		if (y === 9 || y === 15 || y === 51 || y === 57) return "0";
		return x < 13 ? "m" : "n";
	});
}

/** A round shield that hangs from the palisade, with a boss of iron. */
function drawShield(): Sketch {
	return drawFace().each((x, y) => {
		let far = Math.hypot(x - 15.5, y - 31);
		if (far > 12.5) return null;
		if (far > 11.3) return "0";
		if (far > 9) return x + y < 46 ? "m" : "n";
		if (far > 8) return "0";
		if (far < 3.4 && far > 2.4) return "0";
		if (far < 3.4) return x + y < 46 ? "w" : "m";
		return x + y < 46 ? "P" : "Q";
	});
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 5) return along % 12 === 0 ? "0" : band(distance, [[2, "p"]], "u");
		if (distance === 5) return "0";
		if (distance === 12 || distance === 9) return "0";
		if (distance > 9 && distance < 12) return along % 8 === 4 ? "w" : "n";
		return along % 8 === 7
			? "0"
			: band(
					along % 8,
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
		let far = Math.hypot((along % 8) - 3.5, distance - 4.6);
		if (far > 4) return "0";
		if (far < 1.3) return "I";
		return far > 2.8 ? "H" : "G";
	},
	dimmed: { G: "H", H: "I", I: "J", p: "q", u: "J", n: "J", w: "n" },
	jamb: (across, y) => {
		if (across > 13 || y < 2) return null;
		if (across === 0 || across === 13 || y === 2 || y === 63) return "0";
		if (y === 13 || y === 19) return "0";
		if (y > 13 && y < 19) return across < 5 ? "m" : "n";
		return band(
			across,
			[
				[3, "T"],
				[6, "A"],
				[10, "B"],
			],
			"D",
		);
	},
	beyond: "X",
};

/** The floor: earth beaten flat by many boots, with the joints of the old slabs almost gone. */
function drawEarth(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let isWorn = grain(x >> 2, y >> 2, salt + 310) < 0.45;
			if (Math.min(lit, shaded) < 1 && !isWorn) return "c";
			let patch = drift(x, y, salt);
			if (shape === "single" && Math.abs(patch - 0.42) < 0.02) return "c";
			if (patch > 0.6) return "b";
			return patch < 0.3 && tone === 1 ? "e" : "a";
		})
		.tile();
}

/** The planks laid over the earth at a door. */
function drawPlanks(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			let within = along % 8;
			if (within === 7 || across === 0 || across === 31) return "d";
			if (within === 0) return "A";
			if ((across === 4 || across === 27) && within === 3) return "0";
			return within > 4 ? "D" : "B";
		})
		.tile();
}

/** Slits in the palisade with the fire of the next hall behind, by where each one is. */
function drawSlits(places: ReadonlyArray<readonly [x: number, y: number, tall: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y, tall] of places) {
		sketch
			.fill(x - 3, y - 2, 7, tall + 4, "0")
			.fill(x - 2, y - 1, 5, tall + 2, "3")
			.fill(x - 1, y, 3, tall, "2")
			.fill(x, y + (tall >> 1), 1, tall >> 1, "1");
	}
	return sketch.tile();
}

/** Three logs tied together and driven into the floor in the middle of a room. */
function drawStakes(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let off = Math.hypot((x - 15.5) / 15, (y - 57) / 5.6);
		for (let [left, top] of [
			[10, 14],
			[3, 21],
			[17, 18],
		] as const) {
			let within = x - left;
			if (within < 0 || within > 11 || y > 60) continue;
			let point = top + Math.abs(within - 5) * 1.7;
			if (y < point) continue;
			if (y < point + 2 || within === 0 || within === 11) return "0";
			if (y === 37 || y === 43) return "0";
			if (y > 37 && y < 43) return within < 6 ? "m" : "n";
			if (y < point + 5) return "T";
			return band(
				within,
				[
					[4, "A"],
					[8, "B"],
				],
				"D",
			);
		}
		if (off > 1) return null;
		return off > 0.85 ? "0" : "q";
	});
}

/** The dark past the walls, with the points of another palisade far away. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return "X";
			let within = (x + index * 3) % 8;
			let top = 16 + (((x + index * 3) >> 3) % 2) * 4 + Math.abs(within - 3.5);
			return y > top && y < 30 && within < 7 ? "Y" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let stone: Grid = [".00.", "0pq0", "0qu0", ".00."];
	let straw: Grid = ["f...f.", ".f.f..", "..ff.f", ".f..f."];
	let nail: Grid = ["00..", "0m0.", ".0n0", "..00"];
	return {
		...nameSlabs(drawEarth),
		"step-v": drawPlanks(false),
		"step-h": drawPlanks(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "c", b: "e" })),
		),
		...nameMarks("moss", [
			drawScatter([
				[straw, 5, 6],
				[straw, 12, 13],
			]),
			drawScatter([
				[straw, 18, 18],
				[stone, 11, 23],
			]),
			drawScatter([
				[straw, 6, 24],
				[straw, 20, 22],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[stone, 8, 9],
				[nail, 21, 18],
			]),
			drawScatter([[stone, 18, 9]]),
			drawScatter([
				[nail, 11, 16],
				[stone, 22, 7],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawBanner()),
		...halves("post", drawPost()),
		...halves("niche", drawShield()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawSlits([
			[11, 9, 14],
			[21, 9, 14],
		]),
		"vein-1": drawSlits([[16, 7, 18]]),
		"vein-2": drawSlits([
			[9, 11, 11],
			[23, 8, 15],
		]),
		...halves("pillar", drawStakes()),
	};
}

/** Its colors: wood the sun never saw, beaten earth, dull iron and the red of the banners. */
const PALETTE: Palette = {
	...SHADES,
	0: "#160e10",
	1: "#fff4b8",
	2: "#ffb840",
	3: "#e06828",
	a: "#48392c",
	b: "#524232",
	c: "#392c20",
	d: "#281d17",
	e: "#423327",
	f: "#c0a058",
	m: "#a8a4ac",
	n: "#68646e",
	w: "#f0e4cc",
	p: "#a09484",
	q: "#7a6e64",
	u: "#5a504c",
	A: "#cc9456",
	B: "#a87240",
	C: "#885a32",
	D: "#744a2c",
	E: "#50301f",
	G: "#a87442",
	H: "#805430",
	I: "#5c3a26",
	J: "#40291e",
	P: "#c03c30",
	Q: "#8c2828",
	R: "#5c1820",
	Z: "#341f16",
	T: "#e4b878",
	X: "#140e0e",
	Y: "#241a18",
};

/** Its doors: thick stakes side by side, crossed by a beam and studded with iron. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let from = x < 32 ? 31 - x : x - 32;
		if (from === 0) return "0";
		if (y > 26 && y < 38) {
			if (y === 27 || y === 37) return "0";
			if (from % 10 === 5 && y > 30 && y < 34) return "w";
			return y < 31 ? "i" : "k";
		}
		let within = from % 10;
		if (within === 9) return "0";
		return band(
			within,
			[
				[3, "h"],
				[7, "m"],
			],
			"d",
		);
	},
	colors: {
		0: "#160e10",
		h: "#c08a50",
		m: "#94602f",
		d: "#684024",
		i: "#a8a4ac",
		k: "#68646e",
		w: "#f0e4cc",
	},
};

/** The look of the Orc Fortress. */
export const FORTRESS_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#2f140f", strength: 0.93 },
			vein: {
				reach: [
					[18, 1],
					[26, 0.6],
					[36, 0.3],
					[46, 0.12],
				],
				tint: "#ffa040",
				rings: [
					[9, 0.26],
					[18, 0.14],
					[30, 0.06],
				],
				pace: 0.8,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
