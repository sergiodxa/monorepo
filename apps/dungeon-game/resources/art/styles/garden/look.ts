/**
 * The Wild Garden: tall hedges somebody clipped long ago, over a low wall of warm stone, with roses that went on growing,
 * a lawn on the floor and lantern flowers that give a pink light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { DoorLook } from "../../strata/doors";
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

/** A rose, lit from the upper left. */
const ROSE: Grid = [
	"..0000..",
	".0PPQQ0.",
	"0PPQRQQ0",
	"0PQRRPQ0",
	"0QQPPQR0",
	".0QQQR0.",
	"..0000..",
];

/** A bud of the same rose. */
const BUD: Grid = [".00.", "0PQ0", "0QR0", ".00."];

/** A small daisy of the lawn. */
const DAISY: Grid = [".w.w.", "wwyww", ".yyy.", "wwyww", ".w.w."];

/** Petals the wind left on the lawn. */
const PETAL: Grid = ["PP.", "PQQ", ".Q."];

/** Blades of grass that caught the light. */
const BLADES: Grid = ["f...f", ".f.f.", ".bfb."];

/** How wide and how tall a clump of leaves is, in pixels. */
const CLUMP = { wide: 16, tall: 9, half: 9 } as const;

/** The leaves of a hedge: round clumps in rows, each over the one above it. */
function leafAt(x: number, y: number, salt = 0): string {
	let row = Math.floor(y / CLUMP.tall) + 1;
	for (let index = row; index >= row - 2; index--) {
		let shift = index % 2 === 0 ? 0 : CLUMP.wide / 2;
		let across = ((((x + shift) % CLUMP.wide) + CLUMP.wide) % CLUMP.wide) - CLUMP.wide / 2 + 0.5;
		let down = y - index * CLUMP.tall + 1;
		let far = Math.hypot(across / CLUMP.half, down / 7);
		if (far > 1) continue;
		if (far > 0.86) return "k";
		if (down < -3 && across < 4) return grain(index, x >> 4, salt) > 0.35 ? "n" : "m";
		return down > 1.5 ? "M" : "m";
	}
	return "k";
}

/** The blocks of the low wall under the hedge. */
function stoneAt(x: number, y: number): string {
	let row = Math.floor(y / 9);
	let [along, down] = [(x + row * 8) % 16, y % 9];
	if (along === 15 || down === 8) return "V";
	if (down === 0) return "T";
	return down > 5 ? "V" : "U";
}

/** The far wall: a hedge over a low wall, whose ledge is lit. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (y === 0 || y === 63) return "0";
		if (y < 42) return leafAt(x, y, salt);
		if (y === 42 || y === 47) return "0";
		if (y < 47) return y === 43 ? "T" : "U";
		return stoneAt(x, y - 48);
	});
}

/** A column of the garden wall with a ball of stone on it. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		let across = x - 15.5;
		let ball = Math.hypot(across, y - 10);
		if (ball < 9) {
			if (ball > 8) return "0";
			return band(across + (y - 10) * 0.8, [[-3, "T"]], y > 13 ? "V" : "U");
		}
		if (y < 18) return null;
		let half = y < 24 || y > 54 ? 11 : 8;
		if (Math.abs(across) > half + 1) return null;
		if (Math.abs(across) > half || y === 18 || y === 23 || y === 55 || y === 63) return "0";
		return across < -half * 0.4 ? "T" : band(across, [[half * 0.35, "U"]], "V");
	});
}

/** An arch cut in the hedge, with a stone urn full of roses inside. */
function drawArch(): Sketch {
	return drawFace()
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			let top = 16 + across ** 2 * 0.07;
			if (across > 11 || y < top || y > 46) return null;
			return across > 10 || y < top + 1.4 ? "0" : "Z";
		})
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			if (y < 33 || y > 46) return null;
			let half = y < 36 || y > 44 ? 7 : 6.4 - (y - 36) * 0.4;
			if (across > half) return null;
			if (across > half - 1 || y === 33 || y === 46) return "0";
			return x < 13 ? "T" : band(x, [[18, "U"]], "V");
		})
		.stamp(ROSE, 5, 25)
		.stamp(ROSE, 18, 26)
		.stamp(ROSE, 12, 21);
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance > 13) return distance === 14 ? "0" : ["U", "V"][distance - 15]!;
		return { k: "J", M: "I", m: "H", n: "G" }[leafAt(along, distance + 4)] ?? "I";
	},
	trim: (distance, along) => {
		let edge = 8 + Math.round(Math.sin((along / TILE) * Math.PI * 4) * 1.2);
		if (distance <= 0) return "0";
		if (distance > edge) return null;
		if (distance === edge) return "0";
		return leafAt(along, 24 - distance, 3);
	},
	sway: (along) => Math.sin((along / TILE) * Math.PI * 4) * 1.2,
	dimmed: { G: "H", H: "I", I: "J", U: "V" },
	jamb: (across, y) => {
		if (across > 9) return null;
		if (across === 0 || across === 9 || y < 2 || y === 63) return "0";
		if (across < 3) return "T";
		return across > 6 || y % 16 === 15 ? "V" : "U";
	},
	beyond: "X",
};

/** The lawn: soft patches of two greens, with a worn border where one bed ends and another begins. */
function drawLawn(sides: string, tone: 0 | 1, salt: number): Grid {
	let sketch = new Sketch().each((x, y) => {
		let { lit, shaded } = edgesOf(sides, x, y);
		if (Math.min(lit, shaded) < 1) return "c";
		let patch = drift(x, y, salt);
		if (patch > 0.62) return tone === 1 ? "e" : "b";
		if (patch < 0.3) return tone === 1 ? "a" : "c";
		return tone === 1 ? "b" : "a";
	});
	for (let index = 0; index < 2; index++) {
		let x = 4 + Math.floor(grain(index, salt, 71) * 20);
		let y = 4 + Math.floor(grain(index, salt, 72) * 22);
		sketch.stamp(BLADES, x, y);
	}
	return sketch.tile();
}

/** The way through a door: flat stones set in the lawn. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			let along = isTurned ? y : x;
			if (across === 0 || across === 15 || along < 2 || along > 29) return "c";
			if (across === 1) return "T";
			return across > 11 ? "V" : "U";
		})
		.tile();
}

/** A lantern flower on its stem, whose cup holds the light. */
const LANTERN: Grid = [
	"..00..",
	".0220.",
	"021120",
	"021120",
	"022220",
	".0330.",
	"..M0..",
	"..M...",
	"..Mm..",
	".mM...",
	"..M...",
	"..Mm..",
	"..M...",
];

/** Lantern flowers at the foot of the wall, by where each cup is. */
function drawLanterns(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.stamp(LANTERN, x, y).fill(x + 2, y + 12, 1, 32 - y - 12, "M");
	return sketch.tile();
}

/** A bush clipped in two balls that grows from a stone pot. */
function drawTopiary(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let across = x - 15.5;
			if (y >= 46) {
				let half = y < 50 ? 10 : 9 - (y - 50) * 0.22;
				if (Math.abs(across) > half + 1 || y > 62) return null;
				if (Math.abs(across) > half || y === 46 || y === 50 || y === 62) return "0";
				return across < -3 ? "T" : band(across, [[4, "U"]], "V");
			}
			for (let [middle, size] of [
				[33, 14],
				[13, 11],
			] as const) {
				let far = Math.hypot(across, y - middle);
				if (far > size) continue;
				if (far > size - 1) return "0";
				return leafAt(x + 4, y + 2, 5);
			}
			return null;
		})
		.stamp(ROSE, 5, 30)
		.stamp(BUD, 19, 12);
}

/** The dark past the hedges, with leaves barely in sight. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let isLeaf = index > 0 && drift(x, y, index + 20) > 0.66;
			return isLeaf && leafAt(x, y) !== "k" ? "Y" : "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawLawn),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[DAISY, 5, 6],
				[DAISY, 13, 12],
			]),
			drawScatter([
				[DAISY, 18, 19],
				[BLADES, 9, 24],
			]),
			drawScatter([
				[DAISY, 22, 7],
				[BLADES, 15, 11],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[PETAL, 7, 9],
				[PETAL, 21, 17],
			]),
			drawScatter([
				[PETAL, 19, 21],
				[PETAL, 8, 14],
			]),
			drawScatter([[PETAL, 11, 10]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0).stamp(BUD, 6, 12).stamp(ROSE, 19, 26)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2).stamp(ROSE, 4, 9).stamp(BUD, 22, 17).stamp(ROSE, 11, 31)),
		...halves("face-3", drawFace(3).stamp(BUD, 23, 8)),
		...halves("post", drawPost()),
		...halves("niche", drawArch()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawLanterns([
			[4, 8],
			[13, 2],
			[22, 11],
		]),
		"vein-1": drawLanterns([
			[8, 10],
			[19, 5],
		]),
		"vein-2": drawLanterns([
			[3, 12],
			[12, 6],
		]),
		...halves("pillar", drawTopiary()),
	};
}

/** Its colors: a warm lawn, hedges of a fresh green, stone the color of honey and pink roses. */
const PALETTE: Palette = {
	...SHADES,
	1: "#fffaf0",
	2: "#ffb0d4",
	3: "#e06ca4",
	a: "#4a6434",
	b: "#567238",
	c: "#3d562f",
	d: "#26371f",
	e: "#63803e",
	f: "#8cac52",
	A: "#dcc090",
	B: "#b4946c",
	C: "#8c7058",
	D: "#64504a",
	E: "#42343a",
	G: "#74a848",
	H: "#4c8440",
	I: "#336236",
	J: "#1e3c2a",
	k: "#1b3a28",
	M: "#2f6a38",
	m: "#4c9444",
	n: "#8ccc5c",
	P: "#ffd0dc",
	Q: "#f07c9c",
	R: "#b03c68",
	T: "#f4dcac",
	U: "#c8a878",
	V: "#8c7058",
	X: "#0e1a14",
	Y: "#182c1e",
	Z: "#12201a",
	w: "#fff8f0",
	y: "#ffd050",
};

/** A white lattice with roses that climb it, in two leaves. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let from = x < 32 ? 31 - x : x - 32;
		if (from === 0) return "0";
		let rose = [
			[12, 14],
			[21, 40],
			[8, 47],
		].find(([across, down]) => Math.hypot(from - across!, y - down!) < 5.6);
		if (rose !== undefined) {
			let far = Math.hypot(from - rose[0]!, y - rose[1]!);
			if (far > 4.6) return "0";
			return band(far, [[1.4, "r"]], y < rose[1]! ? "p" : "q");
		}
		if (from < 4 || from > 27 || y < 5 || y > 54) return from === 3 || y === 4 ? "d" : "h";
		let [one, other] = [(from + y) % 12, (from - y + 96) % 12];
		if (one < 3 || other < 3) return one === 2 || other === 2 ? "d" : "m";
		return "g";
	},
	colors: {
		0: "#14111d",
		h: "#fff4e0",
		m: "#e4ccac",
		d: "#a08468",
		g: "#234a30",
		p: "#ffd0dc",
		q: "#f07c9c",
		r: "#b03c68",
	},
};

/** The look of the style. */
export const GARDEN_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0e2316", strength: 0.93 },
			vein: {
				reach: [
					[24, 1],
					[32, 0.7],
					[40, 0.4],
					[48, 0.18],
				],
				tint: "#ff9cc8",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.08],
				],
				pace: 0.16,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
