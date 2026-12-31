/**
 * The frozen underworld: walls of old ice with snow on their top, over dark slate whose joints the
 * frost filled. Whoever fell here is still inside the walls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { grain, Sketch, TILE } from "../sketch";
import { CRACKS } from "../tiles/marks";
import { VEINS } from "../tiles/veins";
import { familyOf, join } from "../tileset";

import type { Stratum } from "./stratum";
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

/** Where the faces of the ice meet: points that repeat every tile, with the tone of each face. */
const FACETS = [
	[4, 6, 0],
	[19, 3, 1],
	[28, 14, 2],
	[11, 17, 1],
	[2, 28, 2],
	[21, 25, 0],
	[13, 36, 2],
	[30, 35, 1],
	[6, 45, 0],
	[23, 47, 1],
] as const;

/** The ice at a pixel: flat faces with a bright line where two of them meet. */
function iceAt(x: number, y: number): string {
	let near = { far: Infinity, tone: 0, side: 0 };
	let second = Infinity;
	for (let [cx, cy, tone] of FACETS) {
		for (let turn of [-TILE, 0, TILE]) {
			let [across, down] = [x - cx - turn, (y - cy) * 0.85];
			let far = Math.hypot(across, down) + across * 0.18;
			if (far < near.far) {
				second = near.far;
				near = { far, tone, side: across + down };
			} else if (far < second) second = far;
		}
	}
	let edge = second - near.far;
	if (edge < 0.9) return near.side < 0 ? "T" : "D";
	if (edge < 2 && near.side < 0) return "A";
	return "BCD"[near.tone]!;
}

/** How long the icicle over a column is. */
function icicle(x: number): number {
	let index = Math.floor(x / 5);
	let across = Math.abs((x % 5) - 2);
	return x > 29 ? 0 : 6 + Math.max(0, 1 - across / 2.4) * (4 + grain(index, 0, 111) * 13);
}

/** The height of the snow against the foot of the wall. */
function driftAt(x: number): number {
	return 56 - Math.sin((x / TILE) * Math.PI * 2) * 2.4;
}

/** The far wall: ice with icicles over it and snow gathered at its foot. */
function drawFace(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let hang = icicle(x);
		if (y < 2 || y === 63) return "0";
		if (y < 5) return "g";
		if (y < 6) return "h";
		if (y < hang) return ["T", "g", "T", "A", "A"][x % 5]!;
		if (y < hang + 1) return "E";
		let snow = driftAt(x);
		if (y > snow) return y < snow + 2 || grain(x >> 1, y, 112) < 0.2 ? "g" : "h";
		if (y > snow - 1) return "E";
		return iceAt(x, y);
	});
}

/** A pillar of ice that froze as it fell down the wall. */
function drawPost(): Sketch {
	return drawFace().each((x, y) => {
		let half =
			9 + Math.sin(y / 7) * 1.4 + (y > 44 ? (y - 44) / 4 : 0) + (y < 14 ? (14 - y) / 3 : 0);
		let off = x - 15.5;
		if (Math.abs(off) > Math.min(half, 15.4) || y < 5 || y > 62) return null;
		if (Math.abs(off) > Math.min(half, 15.4) - 1) return "0";
		let line = Math.floor((off + Math.sin(y / 9) * 1.5 + 16) / 3.4);
		let tone = ["T", "A", "T", "B", "A", "B", "C", "D", "C", "D"][line] ?? "C";
		return grain(x, y >> 3, 113) < 0.1 ? "T" : tone;
	});
}

/** Somebody inside the ice, still holding their sword. */
function drawFallen(): Sketch {
	let figure = [
		".....qqqq.....",
		"....qqqqqq....",
		"....qppppq....",
		"....qp0p0p....",
		"....qppppq....",
		".....qppq.....",
		"...qqqqqqqq...",
		"..qqqqqqqqqq..",
		"..qqqpqqpqqq..",
		"..qqqqqqqqqq..",
		"..qq.qqqq.qq..",
		"..pp.qqqq.pp..",
		"...pppTTppp...",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....q.Tq.....",
	];
	return drawFace()
		.each((x, y) => {
			let far = Math.hypot((x - 15.5) / 12, (y - 35) / 19);
			if (far > 1 || y > 58) return null;
			if (far > 0.93) return x + y < 50 ? "T" : "D";
			return far > 0.86 ? "A" : "E";
		})
		.stamp(figure, 9, 27)
		.each((x, y) => {
			let isGlare = Math.abs(x + y * 0.8 - 40) < 1.6 && y > 19 && y < 44;
			return isGlare ? "A" : null;
		});
}

const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 3) return "g";
		if (distance === 3) return "h";
		let across = (along + distance * 0.8) % 16;
		if (across < 1.2) return "T";
		if (across < 3) return "G";
		if (across > 14.6) return "J";
		return (Math.floor((along + distance * 0.8) / 16) + 2) % 2 === 0 ? "H" : "I";
	},
	trim: (distance, along) => {
		if (distance < 1) return "0";
		if (distance > 9) return null;
		if (distance > 7) return grain(along, distance, 114) > 0.5 ? "V" : null;
		if (distance > 5) return "U";
		return grain(along >> 1, distance >> 1, 115) < 0.12 ? "h" : "g";
	},
	sway: (along) => Math.sin((along / TILE) * Math.PI * 2) * 1.8,
	dimmed: { G: "H", H: "I", I: "J", T: "G", g: "h", h: "U" },
	jamb: (across, y) => {
		let edge = 12 + Math.round(Math.sin(y / 8) * 1.5);
		if (across > edge || y < 2) return null;
		if (across === edge || across === 0 || y === 63) return "0";
		if (y < 7) return "g";
		if (y > 58) return y === 59 ? "g" : "h";
		return ["T", "A", "A", "B", "T", "B", "C", "B", "C", "D", "D", "E", "D"][across - 1] ?? "D";
	},
	beyond: "X",
};

/** The floor: slabs of slate, with frost that spreads from their joints. */
function drawSlate(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			let edge = Math.min(lit, shaded);
			let frost = grain(x, y, salt + 116);
			if (shaded === 0) return frost < 0.55 ? "f" : "d";
			if (edge < 3 && frost < 0.34 - edge * 0.1) return "f";
			if (lit === 0) return "b";
			if (shaded === 1) return "d";
			let layer = grain((x + y * 2) >> 3, y >> 2, salt + 117);
			if (layer < 0.14) return "c";
			let base = tone === 0 ? "a" : "e";
			return frost > 0.985 ? "b" : base;
		})
		.tile();
}

/** Two steps under trodden snow. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			let key = "ggghhhUUUUUVVdd0"[across]!;
			return key !== "0" && grain(x >> 1, y >> 1, 118) < 0.1 ? "U" : key;
		})
		.tile();
}

const SHARD: Grid = ["..o..", ".oTo.", "oTAo.", "oABDo", ".ooo."];
const SPIKE: Grid = ["...o...", "..oTo..", "..oAo..", ".oTADo.", ".oABDo.", "oTABDDo", ".ooooo."];
const FLAKE: Grid = ["..g..", "g.g.g", ".ggg.", "g.g.g", "..g.."];

/** A column of blue ice, with snow on its head and around its foot. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			let off = x - 15.5;
			let half = 9 + Math.max(0, y - 46) * 0.42 + Math.max(0, 22 - y) * 0.5;
			half = Math.min(15.5, half + Math.sin(y / 6) * 0.7);
			if (y < 6 || y > 60 || Math.abs(off) > half) return null;
			if (Math.abs(off) > half - 1) return "0";
			let line = Math.floor(((off + half) / (half * 2)) * 9);
			let key = "TABTBCBDE"[line]!;
			return grain(x >> 1, (y + x) >> 3, 119) < 0.13 ? "T" : key;
		})
		.each((x, y) => {
			let across = (x - 15.5) / 16;
			let head = Math.hypot(across, (y - 10) / 9);
			let hang = 14 + Math.sin(x * 0.9) * 3 + Math.sqrt(Math.max(0, 1 - across ** 2)) * 5;
			if (head > 1 && (y < 10 || y > hang || Math.abs(across) > 0.97)) return null;
			if (head > 0.94 && y < 11) return "0";
			if (y > hang - 1 && y > 10) return "0";
			if (y > hang - 3) return "U";
			return y > 13 ? "h" : "g";
		})
		.each((x, y) => {
			let base = Math.hypot((x - 15.5) / 16, (y - 58) / 6);
			if (base > 1 || y < 54 + Math.sin(x * 0.8)) return null;
			if (base > 0.9 && y > 58) return "0";
			return y > 59 ? "h" : "g";
		});
}

/** The dark past the walls, with the edge of a face of ice. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 120) > 0.99 ? "Y" : "X";
			let line = x * (index === 2 ? -0.7 : 0.7) + (index === 2 ? 28 : 5);
			let off = y - line;
			if (x < 5 || x > 27 || Math.abs(off) > 2) return "X";
			return off < 0 ? "Y" : "Z";
		})
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	let glint = (sketch: Sketch, at: number) =>
		sketch.each((x, y) => {
			let line = x + y * 0.7 - at;
			let isLine = (line > 0 && line < 3) || (line > 5 && line < 6);
			return isLine && y > 18 && y < 50 ? "T" : null;
		});
	return {
		...nameSlabs(drawSlate),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks(
			"crack",
			CRACKS.map((crack) => rekey(crack, { d: "f", b: "d" })),
		),
		...nameMarks("moss", [
			drawPatch(
				[
					[7, 7, 8, 5],
					[16, 10, 7, 4],
				],
				"ghU",
				31,
			),
			drawPatch(
				[
					[14, 24, 10, 4.5],
					[22, 20, 6, 3.6],
				],
				"ghU",
				32,
			),
			drawScatter([
				[SPIKE, 5, 18],
				[SHARD, 13, 21],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[SHARD, 7, 8],
				[FLAKE, 21, 20],
			]),
			drawScatter([
				[FLAKE, 8, 21],
				[SHARD, 21, 9],
			]),
			drawScatter([[SHARD, 13, 17]]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace()),
		...halves("face-1", glint(drawFace(), 38)),
		...halves("face-2", drawFace().stamp(rekey(CRACKS[3]!, { d: "E", b: "T" }), 0, 19)),
		...halves("face-3", drawFace().stamp(SPIKE, 5, 53).stamp(SPIKE, 12, 55).stamp(SHARD, 21, 56)),
		...halves("post", drawPost()),
		...halves("niche", drawFallen()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": drawBeyond(3),
		...VEINS,
		...halves("pillar", drawPillar()),
	};
}

/** Its colors: pale ice and snow on the walls, dark slate on the floor. */
const PALETTE: Palette = {
	...SHADES,
	0: "#10162c",
	1: "#ffffff",
	2: "#d0a0ff",
	3: "#7c58e0",
	a: "#2f3a5c",
	b: "#48577e",
	c: "#28324f",
	d: "#1a2138",
	e: "#344064",
	f: "#7f9cc4",
	g: "#f2faff",
	h: "#c8dcf4",
	p: "#a8c8ea",
	q: "#1a2850",
	A: "#b4e0f8",
	B: "#84bce8",
	C: "#6499d2",
	D: "#4a78b4",
	E: "#30508c",
	G: "#94c8ec",
	H: "#6ca0d4",
	I: "#4f7cb8",
	J: "#365a94",
	T: "#e2f8ff",
	U: "#98b4dc",
	V: "#54709c",
	X: "#121a30",
	Y: "#1f2a48",
	Z: "#0c1222",
	o: "#1c2c54",
};

/** The frozen underworld. */
export function createFrozen(): Stratum {
	return {
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0d1a44", strength: 0.94 },
			vein: {
				reach: [
					[24, 1],
					[31, 0.7],
					[38, 0.4],
					[46, 0.18],
				],
				tint: "#a878ff",
				rings: [
					[9, 0.24],
					[18, 0.14],
					[30, 0.07],
				],
				pace: 0.14,
			},
			floor: null,
		},
	};
}
