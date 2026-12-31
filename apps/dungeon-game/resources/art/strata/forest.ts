/**
 * The buried forest: walls of trunks that grew so close they became one, over a floor of moss and
 * fallen leaves, with glowing mushrooms where the caves have crystal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";
import { CRACKS } from "../tiles/marks";
import { familyOf, join } from "../tileset";

import type { Stratum } from "./stratum";
import type { Skin } from "./walls";

import {
	drawPatch,
	drawScatter,
	drift,
	nameMarks,
	nameSlabs,
	rekey,
	SHADES,
	SHADOWS,
} from "./texture";
import { drawWalls, halves } from "./walls";

/** The keys across a trunk, from its lit side to its shaded one. */
const TRUNK = "0ABBCBCCCDCDDEE0";

/** The bark of a trunk, whose ridges run along it and wander a little. */
function barkAt(across: number, along: number, salt: number): string {
	let bend = Math.round(Math.sin(((along + salt * 9) / 32) * Math.PI) * 1.2);
	let key = TRUNK[across]!;
	if (key === "0") return key;
	let ridge = grain((across + bend) >> 1, (along + salt * 5) >> 3, salt + 60);
	if (ridge < 0.2) return key === "A" || key === "B" ? "D" : "E";
	if (ridge > 0.86) return key === "C" ? "B" : key;
	return key;
}

/** How far the leaves hang from the top of the far wall at a column. */
function fringe(x: number): number {
	return 5 + Math.round(drift(x, 0) * 9) + (grain(x >> 1, 0, 61) > 0.6 ? 2 : 0);
}

/** The far wall: two trunks to a tile, leaves over them and their roots spreading on the floor. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let hang = fringe(x);
		if (y < hang) {
			if (y < 2) return "0";
			if (y === hang - 1) return "M";
			return band(
				grain(x >> 1, y >> 1, 62),
				[
					[0.3, "M"],
					[0.78, "m"],
				],
				"n",
			);
		}
		if (y < hang + 3) return "0";
		let trunk = x >> 4;
		let across = x % 16;
		if (y > 47) {
			let flare = Math.abs(across - 7.5) - 4 + Math.max(0, 58 - y) * 0.42;
			let hollow = y > 53 && flare > 2.4 && (across < 3 || across > 12);
			if (y === 63 || hollow) return "0";
			if (y > 58 && grain(x >> 1, y >> 1, 63) > 0.55) return y > 61 ? "M" : "m";
			let lines = (across + (y >> 1) * (across < 8 ? 1 : -1) + 32) % 5 === 0;
			return lines ? "E" : barkAt(across, y, trunk + salt * 2);
		}
		return barkAt(across, y, trunk + salt * 2);
	});
}

/** A trunk twice as thick as the rest, standing out of the wall. */
function drawPost(): Sketch {
	let keys = "0TAABABBBBCBCCBCCCDCDDEE0";
	return drawFace().each((x, y) => {
		let flare = y > 48 ? Math.floor((y - 48) / 5) : 0;
		let across = Math.floor(((x - 4 + flare) / (24 + flare * 2)) * 24);
		if (x < 4 - flare || x > 28 + flare || y < 3 || y === 63) return null;
		if (y < fringe(x) - 3) return null;
		let key = keys[Math.min(24, across)]!;
		if (key === "0") return key;
		let ridge = grain(across >> 1, (y + across) >> 3, 64);
		if (ridge < 0.22) return across < 12 ? "D" : "E";
		return ridge > 0.84 && across < 16 ? "A" : key;
	});
}

/** A hollow in a trunk, with two eyes that somebody carved, or that something left. */
function drawHollow(): Sketch {
	return drawPost().each((x, y) => {
		let far = Math.hypot((x - 15.5) / 7.5, (y - 33) / 12);
		if (far > 1.32) return null;
		if (far > 1.1) return x < 15 ? "T" : "B";
		if (far > 0.96) return "0";
		if (y > 29 && y < 33 && (Math.abs(x - 12) < 1.6 || Math.abs(x - 19) < 1.6)) return "2";
		return y > 39 ? "E" : "Z";
	});
}

/** What a trunk looks like along a side wall, where roots cross it from the floor up. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0) return "0";
		let joint = along % 16;
		if (joint > 14) return distance > 2 ? "0" : "J";
		let root = grain(joint >> 1, distance >> 2, 65);
		let key = "0GGGIHHHHHHHIIIJJ0"[distance]!;
		if (joint < 2 && key === "H") return "G";
		if (joint > 11 && key === "H") return "I";
		return root < 0.22 && key !== "0" ? "I" : key;
	},
	trim: (distance, along) => {
		if (distance < 0) return "0";
		if (distance === 0) return "0";
		if (distance > 8) return null;
		let leaf = grain(along >> 1, distance >> 1, 66);
		if (distance > 6) return leaf > 0.5 ? "M" : null;
		if (distance < 3) return leaf > 0.55 ? "n" : "m";
		return band(
			leaf,
			[
				[0.35, "M"],
				[0.9, "m"],
			],
			"n",
		);
	},
	sway: (along) => Math.sin((along / TILE) * Math.PI * 4) * 1.6,
	dimmed: { G: "H", H: "I", I: "J" },
	jamb: (across, y) => {
		let edge = 11 + Math.round(Math.sin(y / 6) * 1.6) + (y > 50 ? (y - 50) >> 2 : 0);
		if (across > edge || y < 2) return null;
		if (across === edge || across === 0 || y === 63) return "0";
		if (across < 3) return "T";
		let ridge = grain(across >> 1, y >> 3, 67);
		return band(
			ridge + across * 0.03,
			[
				[0.28, "V"],
				[0.95, "U"],
			],
			"V",
		);
	},
	beyond: "X",
};

/** The floor: dark earth where moss grows in soft patches, with blades that catch the light. */
function drawEarth(salt: number): Grid {
	let sketch = new Sketch().each((x, y) => {
		let patch = drift(x, y, salt);
		let chance = grain(x, y, salt + 70);
		if (patch > 0.64) return chance > 0.93 ? "b" : "e";
		if (patch < 0.3) return chance < 0.05 ? "d" : "c";
		return chance < 0.02 ? "c" : "a";
	});
	for (let index = 0; index < 3; index++) {
		let x = 4 + Math.floor(grain(index, salt, 71) * 22);
		let y = 4 + Math.floor(grain(index, salt, 72) * 22);
		sketch.stamp(index % 2 === 0 ? ["f...f", ".b.b.", ".bbb."] : [".f.", "b.b"], x, y);
	}
	return sketch.tile();
}

/** The way through a door: roots worn into steps. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let [along, across] = isTurned ? [y, x] : [x, y];
			let line = (across + Math.round(Math.sin((along / TILE) * Math.PI * 2) * 1.5) + 32) % 16;
			let key = "pqqrqqrr"[line];
			if (key !== undefined) return grain(along >> 2, line, 73) < 0.2 ? "r" : key;
			return line === 8 ? "0" : (["d", "c"][line - 9] ?? (grain(x, y, 74) < 0.05 ? "c" : "a"));
		})
		.tile();
}

const LEAVES: ReadonlyArray<Grid> = [
	[".lo", "loo", "ok."],
	["ol..", "kool", ".ko."],
	["y.", "yo", ".k"],
];
const TOADSTOOL: Grid = [".xxx.", "xgxxx", "zxxgz", ".wwz.", ".wz..", ".dd.."];
const FERN: Grid = [
	"..n....n..",
	"n.m.nn.m.n",
	".mm.mm.mm.",
	"n.mmmmmm.n",
	".mmMmmMmm.",
	"..MMmmMM..",
	"...dMMd...",
];

/** The keys of a crack in stone turned into a thin root that lies on the earth. */
const AS_ROOT = { d: "q", b: "d" };

/** A mushroom on the bark, by the middle of its foot and its size. */
function drawMushrooms(
	pieces: ReadonlyArray<readonly [x: number, foot: number, half: number, height: number]>,
): Grid {
	let sketch = new Sketch();
	for (let [middle, foot, half, height] of pieces) {
		sketch.fill(middle - 2, foot - height, 4, height + 1, "0");
		sketch.fill(middle - 1, foot - height, 2, height, "1");
		let top = foot - height;
		sketch.each((x, y) => {
			let across = (x - middle + 0.5) / (half + 1);
			let up = (top + 1 - y) / (half * 0.95 + 1);
			if (up < 0 || across ** 2 + up ** 2 > 1) return null;
			let inner = ((x - middle + 0.5) / half) ** 2 + ((top - y) / (half * 0.95)) ** 2;
			if (inner > 1 || y > top) return "0";
			if (y === top) return "1";
			if (grain(x >> 1, y >> 1, middle) > 0.8) return "1";
			return across < 0.15 ? "2" : "3";
		});
	}
	return sketch.tile();
}

/** An old trunk that holds the roof: its roots grip the floor, and its cut top is out of sight. */
function drawTrunk(): Sketch {
	let keys = "0TABABBBCBBCCCDCCDDEE0";
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 4) return null;
			let flare = Math.max(0, y - 40) ** 1.5 / 14 + Math.max(0, 14 - y) * 0.35;
			let half = Math.min(15.5, 9 + flare);
			let off = x - 15.5;
			let gap = y > 54 && Math.abs(Math.sin(x * 0.55 + 0.6)) < (y - 54) / 9;
			if (Math.abs(off) > half || gap) return null;
			let across = Math.min(21, Math.floor(((off + half) / (half * 2)) * 22));
			let key = keys[across]!;
			if (key === "0" || y === 63) return "0";
			let ridge = grain(across >> 1, (y + across) >> 3, 68);
			if (ridge < 0.2) return across < 11 ? "D" : "E";
			return ridge > 0.85 && across < 13 ? "T" : key;
		})
		.each((x, y) => {
			let hang = 13 + Math.round(Math.sin(x * 0.7) * 2 + grain(x, 0, 69) * 3);
			let off = Math.abs(x - 15.5);
			if (off > 15.5 - Math.max(0, 5 - y) * 1.5 || y > hang - off * 0.2 || y < 1) return null;
			let isEdge = y < 2 || y > hang - off * 0.2 - 1 || off > 14.5 - Math.max(0, 5 - y) * 1.5;
			if (isEdge) return "0";
			return band(
				grain(x >> 1, y >> 1, 70) + y * 0.018,
				[
					[0.4, "n"],
					[0.95, "m"],
				],
				"M",
			);
		});
}

/** The dark past the walls, with the ends of some roots. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 75) > 0.99 ? "Y" : "X";
			let middle = 14 + Math.sin((x / TILE) * Math.PI * 2 + index) * 5 * index * 0.6;
			let off = Math.abs(y - middle);
			if (off < 1.4 && x > 3 && x < 28) return y < middle ? "Y" : "Z";
			return "X";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let trunk = drawTrunk();
	return {
		...nameSlabs((_sides, _tone, salt) => drawEarth(salt)),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, AS_ROOT)),
		),
		...nameMarks("moss", [
			drawScatter([
				[FERN, 3, 3],
				[FERN, 12, 7],
			]),
			drawScatter([
				[TOADSTOOL, 7, 17],
				[TOADSTOOL.slice(0, 5), 14, 20],
				[FERN, 18, 14],
			]),
			drawPatch(
				[
					[7, 24, 7, 5],
					[17, 27, 8, 4],
				],
				"nmM",
				3,
			),
		]),
		...nameMarks("chips", [
			drawScatter([
				[LEAVES[0]!, 6, 7],
				[LEAVES[1]!, 18, 16],
				[LEAVES[2]!, 25, 6],
			]),
			drawScatter([
				[LEAVES[1]!, 5, 20],
				[LEAVES[2]!, 14, 9],
				[LEAVES[0]!, 23, 24],
			]),
			drawScatter([
				[LEAVES[2]!, 9, 12],
				[LEAVES[0]!, 21, 9],
				[LEAVES[1]!, 13, 25],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2).stamp(FERN, 3, 54).stamp(FERN, 17, 55)),
		...halves("face-3", drawFace(3).stamp([".00.", "0AB0", "0BE0", "0EC0", ".00."], 5, 28)),
		...halves("post", drawPost()),
		...halves("niche", drawHollow()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawMushrooms([
			[9, 26, 4, 7],
			[24, 27, 4, 5],
			[17, 26, 7, 13],
		]),
		"vein-1": drawMushrooms([
			[22, 24, 6, 11],
			[11, 27, 5, 7],
			[27, 28, 3, 4],
		]),
		"vein-2": drawMushrooms([
			[13, 23, 7, 10],
			[23, 27, 5, 9],
			[7, 28, 3, 4],
		]),
		...halves("pillar", trunk),
	};
}

/** Its colors: warm bark, moss on top of the walls, and a cold green floor. */
const PALETTE: Palette = {
	...SHADES,
	1: "#f2fff0",
	2: "#7af0c0",
	3: "#2fa890",
	a: "#34463f",
	b: "#4b6350",
	c: "#2f403a",
	d: "#1e2b2a",
	e: "#374b42",
	f: "#6b875a",
	p: "#8a6c50",
	q: "#6b5040",
	r: "#4b3832",
	A: "#d0a478",
	B: "#a87c58",
	C: "#875f47",
	D: "#64443a",
	E: "#42292c",
	G: "#a07656",
	H: "#7c5844",
	I: "#573c36",
	J: "#38262a",
	T: "#ecc898",
	U: "#b08662",
	V: "#74523f",
	X: "#141d1c",
	Y: "#233029",
	Z: "#0c1213",
	m: "#5c8f48",
	n: "#a2cc62",
	M: "#33603f",
	l: "#e2a04c",
	o: "#b8683a",
	k: "#6e3a30",
	y: "#d8c860",
	x: "#c8504c",
	z: "#8c2f40",
	g: "#ffe8d0",
	w: "#e8d8b8",
};

/** The buried forest. */
export function createForest(): Stratum {
	return {
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0b231a", strength: 0.95 },
			vein: {
				reach: [
					[24, 1],
					[31, 0.7],
					[38, 0.4],
					[45, 0.18],
				],
				tint: "#58ffb8",
				rings: [
					[9, 0.22],
					[18, 0.13],
					[30, 0.07],
				],
				pace: 0.12,
			},
			floor: null,
		},
	};
}
