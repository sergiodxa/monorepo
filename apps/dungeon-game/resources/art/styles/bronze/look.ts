/**
 * The City of Bronze: fronts of polished bronze with their dials and gears at work, streets of plates gone green,
 * and the belts that go through them without stopping.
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
	drawPatch,
	drawScatter,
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

/** The frames a belt goes through before it looks as it did. */
export const BELT_FRAMES = 4;

/** How wide a slat of a belt is, in pixels of a tile. */
const SLAT = 16;

/** The key of a gear at a place from its middle, or null outside of it. */
function gearAt(x: number, y: number, size: number, turn: number, keys: string): string | null {
	let far = Math.hypot(x, y);
	let teeth = Math.sin(Math.atan2(y, x) * Math.round(size * 0.9) + turn) > 0 ? 2 : 0;
	let edge = size + teeth;
	if (far > edge) return null;
	let [light, body, dark] = Array.from(keys) as [string, string, string];
	if (far > edge - 1.2) return "0";
	if (far < size * 0.2) return "0";
	if (far > size * 0.42 && far < size * 0.68) {
		let spoke = Math.abs(Math.sin(Math.atan2(y, x) * 2 + turn * 0.25));
		return spoke < 0.42 ? body : "0";
	}
	if (x + y < -size * 0.4) return light;
	return x + y > size * 0.6 ? dark : body;
}

/** The far wall: a cornice, a frieze of keys, and a front of bronze between two thin pilasters. */
function drawFace(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 3 || y === 63) return "0";
			if (y < 5) return "T";
			if (y < 8) return "B";
			if (y === 8) return "0";
			if (y < 18) {
				let [column, row] = [x % 16, y - 9];
				let isKey =
					row === 1 ||
					(row === 7 && column < 13) ||
					(column === 1 && row > 1 && row < 7) ||
					(column === 12 && row > 3 && row < 7) ||
					(row === 4 && column > 5 && column < 13);
				return isKey ? "T" : "N";
			}
			if (y === 18) return "0";
			if (y === 58) return "T";
			if (y === 62) return "E";
			if (y > 57) return "M";
			if (y === 57) return "0";
			let side = Math.min(x, 31 - x);
			if (side === 0) return "0";
			if (side < 4) return "TAC"[side - 1]!;
			if (side === 4) return "0";
			if (y === 19 || y === 56) return "D";
			if (x + y * 0.5 < 24) return "A";
			return x - y * 0.4 > 8 ? "C" : "B";
		})
		.each((x, y) => (y > 21 && y < 55 && (x === 6 || x === 25) && y % 6 < 2 ? "T" : null));
}

/** A front with two gears that turn into each other behind an opening. */
function drawGears(): Sketch {
	return drawFace().each((x, y) => {
		if (x < 7 || x > 24 || y < 22 || y > 53) return null;
		if (x === 7 || x === 24 || y === 22 || y === 53) return "0";
		return gearAt(x - 14, y - 32, 7.4, 0, "TBD") ?? gearAt(x - 18, y - 45, 6, 1.4, "LMN") ?? "Z";
	});
}

/** A front with a dial on it, its needle a little before the end. */
function drawDial(): Sketch {
	return drawFace().each((x, y) => {
		let far = Math.hypot(x - 15.5, y - 36);
		if (far > 10) return null;
		if (far > 9) return "0";
		if (far > 7) return x + y < 50 ? "T" : "D";
		if (far > 6.2) return "0";
		let angle = Math.atan2(y - 36, x - 15.5);
		if (far < 1.4) return "0";
		if (Math.abs(Math.sin(angle + 0.7)) * far < 0.8 && x > 15) return "3";
		return far > 4.6 && Math.abs(Math.sin(angle * 4)) < 0.3 ? "0" : "u";
	});
}

/** A front with a window of small panes, and the light of somebody who is not there. */
function drawWindow(): Sketch {
	return drawFace().each((x, y) => {
		let across = Math.abs(x - 15.5);
		let half = y < 32 ? Math.sqrt(Math.max(0, 1 - ((32 - y) / 8) ** 2)) * 7.5 : 7.5;
		if (y < 24 || y > 51 || across > half) return null;
		if (across > half - 1 || y === 51 || y === 24) return "0";
		if (across < 1 || y % 9 === 5) return "D";
		if (y + across > 46) return "3";
		return grain(x >> 1, y >> 1, 220) > 0.4 ? "2" : "1";
	});
}

/** A column with a foot and a head, wound with a pipe gone green. */
function drawPost(): Sketch {
	let keys = "0TTAABBBBCCCDDE0";
	return drawFace()
		.each((x, y) => {
			let key = keys[x - 8];
			if (key === undefined || y < 9 || y > 56) return null;
			let wound = (y + x * 0.7) % 17;
			if (wound < 1 || (wound > 5 && wound < 6)) return "0";
			if (wound < 5)
				return band(
					wound,
					[
						[2, "L"],
						[4, "M"],
					],
					"N",
				);
			return key;
		})
		.fill(4, 4, 24, 7, "0")
		.fill(5, 5, 22, 2, "T")
		.fill(5, 7, 22, 3, "B")
		.fill(4, 54, 24, 9, "0")
		.fill(5, 55, 22, 2, "T")
		.fill(5, 57, 22, 5, "C");
}

/** A niche with the statue of a smith's dog, sitting. */
function drawNiche(): Sketch {
	return drawFace()
		.each((x, y) => {
			let across = Math.abs(x - 15.5);
			let half = y < 32 ? Math.sqrt(Math.max(0, 1 - ((32 - y) / 9) ** 2)) * 9.5 : 9.5;
			if (y < 23 || y > 54 || across > half) return null;
			return across > half - 1 || y === 23 || y === 54 ? "0" : "Z";
		})
		.stamp(
			[
				".0..0.....",
				"0L00L0....",
				"0LLLM00...",
				"0L0LMMM0..",
				".0LLMMM0..",
				"..0LMM0...",
				"..0LMN0...",
				".0LLMMN0..",
				".0LMMMN00.",
				".0LMMMNN0.",
				".0LM0MNN0.",
				".0LM0MMNN0",
				"0LLM0LMMN0",
				"0000000000",
			],
			11,
			33,
		)
		.fill(8, 47, 16, 1, "T")
		.fill(8, 48, 16, 5, "C")
		.fill(8, 47, 1, 6, "0")
		.fill(23, 47, 1, 6, "0");
}

/** What the walls are made of. */
const SKIN: Skin = {
	face: drawFace,
	side: (distance, along) => {
		if (distance === 0 || distance === 17 || distance === 6) return "0";
		if (distance < 6) return (along >> 2) % 2 === 0 ? "M" : "N";
		if (along % 16 === 15) return "0";
		if (along % 16 === 0) return "G";
		return band(
			distance,
			[
				[9, "G"],
				[15, "H"],
			],
			"I",
		);
	},
	trim: (distance, along) => {
		if (distance < 1 || distance === 8) return "0";
		if (distance > 8) return null;
		if (distance < 3) return "T";
		if (distance < 6) return along % 8 < 2 ? "V" : "U";
		return "V";
	},
	dimmed: { G: "H", H: "I", I: "J", T: "G", U: "V", M: "N" },
	jamb: (across, y) => {
		if (across > 13 || y < 2) return null;
		if (across === 0 || across === 13 || y === 2 || y === 63) return "0";
		if (y < 9 || y > 55) return y === 3 || y === 56 ? "T" : "M";
		if (y === 9 || y === 55) return "0";
		return "TTUUVUUVUVVD"[across - 1] ?? "V";
	},
	beyond: "X",
};

/** The streets: plates gone green with a rim of bronze, and a square of the old polish in the middle of some. */
function drawPlate(sides: string, tone: 0 | 1, salt: number, shape: SlabShape): Grid {
	let isInlaid = tone === 1 && shape === "single";
	return new Sketch()
		.each((x, y) => {
			let { lit, shaded } = edgesOf(sides, x, y);
			if (shaded === 0) return "d";
			if (lit === 0) return "f";
			let edge = Math.min(lit, shaded);
			if (edge === 1) return tone === 1 ? "p" : "b";
			if (edge === 2) return tone === 1 ? "q" : "a";
			if (edge === 3) return "d";
			let isBolt = (lit === 5 || shaded === 5) && (x + y) % 22 < 2;
			if (isBolt) return "p";
			let square = Math.abs(x - 15.5) + Math.abs(y - 15.5);
			if (isInlaid && square < 9)
				return band(
					square,
					[
						[6, "q"],
						[8, "p"],
					],
					"d",
				);
			let stain = grain(x >> 3, y >> 1, salt + 221);
			if (stain < 0.1) return "c";
			return stain > 0.92 ? "e" : "a";
		})
		.tile();
}

/** Two steps of bronze with a ridge at their edge. */
function drawStep(isTurned: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let across = (isTurned ? x : y) % 16;
			return "fpqqqqqqqqqqrdd0"[across]!;
		})
		.tile();
}

/** A gauge that broke and lets its fire out. */
function drawLeak(places: ReadonlyArray<readonly [x: number, y: number, size: number]>): Grid {
	return new Sketch()
		.each((x, y) => {
			for (let [atX, atY, size] of places) {
				let far = Math.hypot(x - atX, y - atY);
				if (far < size) {
					if (far > size - 1.2) return "0";
					if (far > size - 2.6) return "T";
					return far < size * 0.36 ? "1" : "2";
				}
				let isPipe = Math.abs(x - atX) < 2 && y > atY + size - 1 && y < atY + size + 6;
				if (isPipe) return x < atX - 0.5 ? "L" : "M";
			}
			return null;
		})
		.tile();
}

/** Two great gears standing on a block, the small one in front turning into the large one. */
function drawEngine(): Sketch {
	return new Sketch(TILE * 2)
		.each((x, y) => gearAt(x - 15.5, y - 21, 13, 0.4, "TBD"))
		.each((x, y) => gearAt(x - 21, y - 38, 7.6, 1.2, "LMN"))
		.each((x, y) => {
			if (x < 2 || x > 29 || y < 44 || y > 62) return null;
			if (x === 2 || x === 29 || y === 44 || y === 51 || y === 62) return "0";
			if (y === 45 || y === 52) return "T";
			if (y < 51) return "B";
			if (x % 9 === 4 && (y === 55 || y === 59)) return "T";
			return x < 16 ? "C" : "D";
		});
}

/** The dark past the walls, with more of the city in it. */
function drawBeyond(index: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (index === 0) return grain(x, y, 222) > 0.993 ? "Y" : "X";
			let gear = gearAt(x - 16, y - 16, 10 + index, index, "YYZ");
			return gear === "0" ? "Z" : (gear ?? "X");
		})
		.tile();
}

/** A stretch of belt in one of its frames, carrying to the right: slats with an arrow pressed on them, between two rails. */
function drawBelt(frame: number): Grid {
	return new Sketch()
		.each((x, y) => {
			if (y < 2 || y > 29) return "0";
			if (y < 5) return y === 2 ? "T" : "U";
			if (y > 26) return y === 29 ? "D" : "V";
			if (y === 5 || y === 26) return "0";
			let along = (x - frame * (SLAT / BELT_FRAMES) + TILE) % SLAT;
			if (along === SLAT - 1) return "0";
			let bend = Math.abs(y - 15.5);
			let arrow = (along + bend + 6) % SLAT;
			if (bend < 7 && arrow < 3) return arrow < 1 ? "1" : "2";
			if (along === 0) return "g";
			return along > 12 ? "i" : "h";
		})
		.tile();
}

/** The roller at the end of a belt, on its right. */
function drawRoller(): Grid {
	return new Sketch()
		.each((x, y) => {
			if (x < 24 || y < 1 || y > 30) return null;
			if (x === 24 || x === 31 || y === 1 || y === 30) return "0";
			return "TABCDE"[x - 25]!;
		})
		.tile();
}

/** Turns a tile a quarter, so what pointed right points down. */
function turn(tile: Grid): string[] {
	return Array.from({ length: TILE }, (_, y) =>
		Array.from({ length: TILE }, (_key, x) => tile[TILE - 1 - x]![y]!).join(""),
	);
}

/** Its belts: the four ways each can go, in every frame, and the rollers at their ends. */
function drawBelts(): TileSet {
	let ways = (name: string, right: Grid): TileSet => {
		let left = flip(right);
		return {
			[name.replace("*", "right")]: right,
			[name.replace("*", "left")]: left,
			[name.replace("*", "down")]: turn(right),
			[name.replace("*", "up")]: turn(left),
		};
	};
	return Object.assign(
		ways("roller-*", drawRoller()),
		...Array.from({ length: BELT_FRAMES }, (_, frame) => ways(`belt-*-${frame}`, drawBelt(frame))),
	) as TileSet;
}

/** Its tiles. */
function drawTiles(): TileSet {
	let cog: Grid = [".0.0.", "0TB00", ".B0B.", "00BD0", ".0.0."];
	let screw: Grid = ["00..", "TA0.", "0AB0", ".0D0"];
	return {
		...nameSlabs(drawPlate),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...nameMarks("crack", CRACKS),
		...nameMarks("moss", [
			drawPatch(
				[
					[9, 8, 8, 4],
					[16, 11, 6, 4],
				],
				"LMN",
				224,
			),
			drawScatter([
				[cog, 7, 19],
				[screw, 17, 22],
			]),
			drawPatch(
				[
					[12, 26, 9, 4],
					[22, 24, 6, 3],
				],
				"LMN",
				225,
			),
		]),
		...nameMarks("chips", [
			drawScatter([
				[cog, 8, 9],
				[screw, 21, 18],
			]),
			drawScatter([
				[screw, 17, 9],
				[cog, 7, 22],
			]),
			drawScatter([
				[screw, 22, 7],
				[screw, 11, 17],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace()),
		...halves("face-1", drawGears()),
		...halves("face-2", drawWindow()),
		...halves("face-3", drawDial()),
		...halves("post", drawPost()),
		...halves("niche", drawNiche()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": rekey(drawBeyond(2), { Y: "Z" }),
		"vein-0": drawLeak([
			[10, 9, 6],
			[22, 16, 4.6],
		]),
		"vein-1": drawLeak([[16, 12, 7]]),
		"vein-2": drawLeak([
			[21, 9, 6],
			[10, 17, 4.6],
		]),
		...halves("pillar", drawEngine()),
		...drawBelts(),
	};
}

/** Its colors: bronze that somebody still polishes, and the green of all the rest. */
const PALETTE: Palette = {
	...SHADES,
	0: "#10141c",
	1: "#fff8d0",
	2: "#ffd458",
	3: "#e88830",
	a: "#24484c",
	b: "#3c6c6c",
	c: "#1c383e",
	d: "#122428",
	e: "#2c5658",
	f: "#54908a",
	p: "#a87c48",
	q: "#745434",
	r: "#4c3828",
	g: "#8c8078",
	h: "#544c50",
	i: "#3a343c",
	A: "#f0c070",
	B: "#d09848",
	C: "#ac7438",
	D: "#7c4e2c",
	E: "#4c3024",
	G: "#c89048",
	H: "#a06c38",
	I: "#744a2c",
	J: "#4a3020",
	L: "#98e4c4",
	M: "#54a894",
	N: "#2c6864",
	T: "#ffe8a8",
	U: "#dca050",
	V: "#9c6834",
	X: "#0e1a1e",
	Y: "#1c3438",
	Z: "#0a1216",
	u: "#fff0d0",
};

/** The look of the City of Bronze. */
export const BRONZE_LOOK: StyleLook = {
	draw: () => ({
		tiles: join(familyOf(drawTiles(), PALETTE)),
		palette: PALETTE,
		light: {
			night: { color: "#2b190a", strength: 0.93 },
			vein: {
				reach: [
					[24, 1],
					[32, 0.7],
					[40, 0.4],
					[50, 0.18],
				],
				tint: "#ffd060",
				rings: [
					[10, 0.26],
					[20, 0.16],
					[34, 0.08],
				],
				pace: 0.15,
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
