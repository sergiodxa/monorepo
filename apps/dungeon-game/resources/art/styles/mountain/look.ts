/**
 * The Oni Mountain: halls cut in blue-green rock under beams of red lacquer, snow on every ledge, paper lanterns that
 * swing by themselves, ropes with folded paper, and a floor of flat stones with moss between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { DoorLook } from "../../strata/doors";
import type { Skin } from "../../strata/walls";
import type { TileSet } from "../../tiles";
import type { StyleLook } from "../look";

import { band, grain, Sketch, TILE } from "../../sketch";
import { flip } from "../../sprite";
import { drawScatter, drift, edgesOf, nameMarks, nameSlabs, SHADOWS } from "../../strata/texture";
import { drawWalls, halves } from "../../strata/walls";
import { CRACKS } from "../../tiles/marks";
import { familyOf, join } from "../../tileset";

import { LANTERN } from "./marks/lantern";
import { LEAF } from "./marks/leaf";
import { MASK } from "./marks/mask";
import { MOSS } from "./marks/moss";
import { ROPE } from "./marks/rope";
import { SNOW } from "./marks/snow";
import { PALETTE } from "./palette";

/** The middle of each stone of the wall, in pixels; they go on from one tile to the next. */
const STONES = [
	[4, 6],
	[20, 4],
	[12, 18],
	[28, 20],
	[5, 32],
	[21, 34],
	[13, 46],
	[30, 45],
] as const;

/** Rock cut in flat faces, each with its lit side up. */
function rockAt(x: number, y: number, salt: number): string {
	let [least, next] = [Infinity, Infinity];
	let slope = 0;
	for (let [left, top] of STONES) {
		for (let turn of [-TILE, 0, TILE]) {
			let [right, down] = [x - left - turn, y - top];
			let far = Math.abs(right) * 0.62 + Math.abs(down) + Math.abs(right + down) * 0.2;
			if (far >= least) {
				next = Math.min(next, far);
				continue;
			}
			[next, least] = [least, far];
			slope = down * 1.2 + right * 0.5;
		}
	}
	if (next - least < 1.2) return "E";
	let pit = (grain(x >> 1, y >> 1, salt) - 0.5) * 3;
	return band(
		slope + pit,
		[
			[-5, "A"],
			[1, "B"],
			[7, "C"],
		],
		"D",
	);
}

/** The far wall: a beam of red lacquer with snow on it, the rock, and a drift at its foot. */
function drawFace(salt = 0): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let lip = 4 + Math.round(Math.sin((x / TILE) * Math.PI * 4 + salt) * 1.2 + 1);
		if (y === 0 || y === 63 || y === 15) return "0";
		if (y < lip) return y < 3 ? "g" : "h";
		if (y === lip) return "0";
		if (y < 15) {
			if (x % 16 === 7 || x % 16 === 8) return y < 12 ? "T" : "V";
			return y === lip + 1 ? "R" : band(y, [[12, "P"]], "Q");
		}
		let heap = 3 + Math.round(Math.sin((x / TILE) * Math.PI * 2 + 1) * 1.4 + 1);
		if (63 - y < heap) return 63 - y > heap - 2 ? "g" : "h";
		if (63 - y === heap) return "0";
		return rockAt(x, y - 15, x < 3 || x > 28 ? 0 : salt);
	});
}

/** A post of red lacquer that holds the beam, with a rope of folded paper around it. */
function drawPost(): Sketch {
	return drawFace()
		.each((x, y) => {
			let across = x - 15.5;
			if (y < 15 || Math.abs(across) > 7) return null;
			if (Math.abs(across) > 6 || y > 61) return "0";
			if (y > 54) return across < 0 ? "I" : "J";
			return across < -2.5 ? "R" : band(across, [[2.5, "P"]], "Q");
		})
		.fill(7, 28, 18, 1, "0")
		.fill(7, 29, 18, 3, "w")
		.fill(7, 32, 18, 1, "0")
		.stamp(ROPE, 9, 33)
		.stamp(ROPE, 18, 33);
}

/** A hollow in the rock with a mask left as an offering. */
function drawShrine(): Sketch {
	return drawFace()
		.each((x, y) => {
			let far = Math.max(Math.abs(x - 15.5) / 11, (42 - y) / 20);
			if (far > 1 || y < 22 || y > 56) return null;
			if (far > 0.9 || y === 22) return "0";
			return y > 52 ? "I" : "Z";
		})
		.stamp(MASK, 10, 35);
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17) return "0";
		if (distance < 4) return distance === 1 ? "g" : "h";
		if (distance === 4 || distance === 9) return "0";
		if (distance < 9 && along % 16 < 2) return "T";
		if (distance < 9) return distance < 7 ? "P" : "Q";
		if ((along + distance) % 16 === 0) return "0";
		return grain(along >> 2, distance >> 1, 98) > 0.6 ? "G" : "H";
	},
	trim: (distance, along) => {
		if (distance === 0 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 4) return distance === 1 ? "g" : "h";
		return along % 16 === 15 ? "0" : "Q";
	},
	dimmed: { g: "h", h: "U", P: "Q", T: "V", G: "H", H: "J" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 0 || across === 8 || y < 2) return "0";
		return across < 3 ? "R" : band(across, [[5, "P"]], "Q");
	},
	beyond: "X",
};

/** The floor: flat stones of the river, wide and quiet, with moss where their edges meet. */
function drawPaving(sides: string, tone: 0 | 1, salt: number): Grid {
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (lit === 0 || shaded === 0) return grain(x >> 2, y >> 2, salt + 60) > 0.55 ? "m" : "d";
			if (lit === 1) return "f";
			if (shaded === 1) return "c";
			let worn = drift(x, y, salt);
			if (worn > 0.7) return "e";
			return tone === 1 ? "b" : "a";
		})
		.tile();
}

/** The way through a door: planks laid across. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 8;
			if (across === 7) return "0";
			return across === 0 ? "I" : "J";
		})
		.tile();
}

/** Lanterns that hang from the beam, by where each one is. */
function drawLanterns(places: ReadonlyArray<readonly [x: number, y: number]>): Grid {
	let sketch = new Sketch();
	for (let [x, y] of places) sketch.fill(x + 3, 0, 2, y, "0").stamp(LANTERN, x, y);
	return sketch.tile();
}

/** A stone lantern as tall as somebody, with snow on its roof. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let across = Math.abs(x - 15.5);
		let half = band(
			y,
			[
				[8, "3"],
				[20, "13"],
				[36, "8"],
				[42, "11"],
				[54, "5"],
			],
			"11",
		);
		let wide = y < 20 && y > 7 ? 5 + (y - 8) * 0.75 : Number(half);
		if (y < 3 || y > 62 || across > wide + 1) return null;
		if (across > wide || [3, 20, 36, 42, 54, 62].includes(y)) return "0";
		if (y < 16) return across > wide - 2 ? "h" : "g";
		if (y > 23 && y < 33 && across < 4) return x === 15 || x === 16 ? "0" : "2";
		return x < 13 ? "A" : band(x, [[19, "B"]], "C");
	});
}

/** The dark past the walls, with a few flakes in it. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => (index > 0 && grain(x >> 1, y >> 1, index + 53) > 0.985 ? "Y" : "X"))
		.tile();
}

/** Its tiles. */
function drawTiles(): TileSet {
	return {
		...nameSlabs(drawPaving),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawScatter([
				[MOSS, 5, 6],
				[MOSS, 9, 9],
			]),
			drawScatter([
				[SNOW, 18, 19],
				[SNOW, 14, 23],
			]),
			drawScatter([
				[MOSS, 22, 25],
				[LEAF, 17, 20],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([
				[LEAF, 7, 9],
				[LEAF, 21, 17],
			]),
			drawScatter([[SNOW, 19, 21]]),
			drawScatter([
				[MOSS, 11, 10],
				[LEAF, 16, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace(0)),
		...halves("face-1", drawFace(1)),
		...halves("face-2", drawFace(2)),
		...halves("face-3", drawFace(3)),
		...halves("post", drawPost()),
		...halves("niche", drawShrine()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		"vein-0": drawLanterns([
			[3, 9],
			[20, 13],
		]),
		"vein-1": drawLanterns([
			[6, 13],
			[18, 8],
		]),
		"vein-2": drawLanterns([[12, 10]]),
		...halves("pillar", drawPillar()),
	};
}

/** The sliding doors: paper squares on a frame of red lacquer. */
const DOOR: DoorLook = {
	leaf: (x, y) => {
		let along = x % 32;
		if (x === 31 || x === 32 || along === 0) return "0";
		if (y < 5 || y > 58 || along < 3 || along > 28) return y < 2 || along === 1 ? "h" : "m";
		if (y === 5 || y === 58 || along === 3 || along === 28) return "0";
		if (y === 45) return "0";
		if (y > 45) return (along + 2) % 8 === 0 ? "d" : "m";
		if ((along - 4) % 8 === 7 || (y - 6) % 10 === 9) return "d";
		return (x + y) % 23 < 3 ? "w" : "i";
	},
	colors: {
		0: "#160c14",
		h: "#f07858",
		m: "#b03438",
		d: "#6c2030",
		i: "#e8d8b8",
		k: "#c0a888",
		w: "#fff8e4",
	},
};

/** The look of the style. */
export const MOUNTAIN_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#0b1f33", strength: 0.93 },
			vein: {
				reach: [
					[24, 1],
					[33, 0.7],
					[42, 0.4],
					[52, 0.18],
				],
				tint: "#ffb060",
				rings: [
					[10, 0.26],
					[20, 0.16],
					[33, 0.08],
				],
				pace: 0.5,
			},
			floor: null,
		},
	}),
	door: DOOR,
};
