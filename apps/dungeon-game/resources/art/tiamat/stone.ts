/**
 * What the lair of Tiamat is built with: violet stone in columns under a crust of salt, a floor of dark slabs with
 * salt on it, and at its sides broken pillars and crystals of salt as tall as a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { Skin } from "../strata/walls";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";
import { drawScatter, drift, nameMarks, nameSlabs, SHADES, SHADOWS } from "../strata/texture";
import { drawWalls, halves } from "../strata/walls";
import { DUNGEON_TILES } from "../tiles";

/** The colors of the lair. */
export const LAIR_PALETTE: Palette = {
	...SHADES,
	a: "#332c4a",
	b: "#37304f",
	c: "#2b2540",
	d: "#1a1529",
	e: "#3f3759",
	f: "#4a4268",
	k: "#75689c",
	A: "#8a7cb0",
	B: "#65588c",
	C: "#4a3f6c",
	D: "#352c52",
	E: "#282040",
	g: "#f2ecff",
	h: "#c4b4e0",
	u: "#8c7ab4",
	v: "#5c4c84",
	X: "#0d0a16",
	Y: "#5c4a88",
};

/** How wide each column of the stone of the walls is, and where its two kinds are split. */
const COLUMN = 16;
const JOINTS = [
	[15, 43],
	[27, 50],
] as const;

/** The key of a grain of salt. */
export function saltKey(x: number, y: number): "g" | "h" | "u" {
	let speck = grain(x >> 1, y >> 1, 71);
	if (speck > 0.86) return "g";
	return speck > 0.3 ? "h" : "u";
}

/** How high the salt is against the foot of a wall. */
function heapAt(x: number): number {
	let turn = (x / TILE) * Math.PI * 2;
	return 5 + Math.round(Math.sin(turn + 0.6) * 2 + Math.abs(Math.sin(turn * 2)) * 2);
}

/** How far down the salt hangs from the top of a wall. */
function crustAt(x: number): number {
	let turn = (x / TILE) * Math.PI * 2;
	return 9 + Math.round(Math.sin(turn) * 2 + Math.sin(turn * 3) * 1.6);
}

/** The columns of stone of a wall. */
function columnAt(x: number, y: number): string {
	let along = x % COLUMN;
	if (along === COLUMN - 1) return "0";
	for (let joint of JOINTS[Math.floor(x / COLUMN) % 2]!) {
		let under = y - joint - (along > 8 ? 1 : 0);
		if (under === 0) return "0";
		if (under === 1) return along < 10 ? "A" : "B";
	}
	if (along < 2) return "A";
	if (grain(x >> 1, y >> 2, 5) < 0.07) return "D";
	return band(
		along,
		[
			[7.5, "B"],
			[11.5, "C"],
		],
		"D",
	);
}

/** The marks of claws on some of the walls, or null beside them. */
function clawAt(x: number, y: number): string | null {
	let across = Math.round(x + (y - 18) * 0.35 - 8);
	if (y <= 18 || y >= 44 || across < 0 || across >= 15 || across % 5 >= 2) return null;
	return across % 5 === 0 ? "0" : "A";
}

/** The far wall, with or without the marks of claws. */
function drawFace(hasClaws = false): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		let [up, heap, crust] = [TILE * 2 - 1 - y, heapAt(x), crustAt(x)];
		if (y === 0 || up === 0 || y === crust || up === heap) return "0";
		if (y < crust) {
			if (y < 3) return "g";
			return y < crust - 2 ? "h" : "u";
		}
		if (up < heap) return up > heap - 2 ? "g" : saltKey(x, y);
		return (hasClaws ? clawAt(x, y) : null) ?? columnAt(x, y);
	});
}

/** The face of a side wall, whose top has the same crust. */
function sideAt(distance: number, along: number): string {
	if (distance === 0 || distance === 7 || distance === 17) return "0";
	if (distance < 3) return "g";
	if (distance < 6 + Math.round(Math.sin((along / TILE) * Math.PI * 4))) return "h";
	if (along % COLUMN === COLUMN - 1) return "0";
	if (distance > 13) return "D";
	return along % COLUMN < 2 ? "B" : "C";
}

/** The top edge of a wall. */
function trimAt(distance: number): string | null {
	if (distance === 0 || distance === 8) return "0";
	if (distance > 8) return null;
	return band(
		distance,
		[
			[3, "g"],
			[5, "h"],
		],
		"u",
	);
}

/** The walls of the lair. */
const SKIN: Skin = {
	face: drawFace,
	side: sideAt,
	trim: trimAt,
	dimmed: { g: "u", h: "v", u: "v", A: "C", B: "D", C: "E", D: "E" },
	jamb: (across, y) => {
		if (across > 8) return null;
		if (across === 8 || y < 1) return "0";
		return band(
			across,
			[
				[1.5, "g"],
				[4.5, "h"],
			],
			"u",
		);
	},
	beyond: "X",
};

/** A slab of the floor by the sides where it ends. */
function drawSlab(sides: string, tone: number, salt: number): Grid {
	let [isTop, isLeft] = [sides.includes("n"), sides.includes("w")];
	return new Sketch()
		.each((x, y) => {
			if ((isTop && y === 0) || (isLeft && x === 0)) {
				return grain(x >> 2, y >> 2, salt + 3) > 0.9 ? "f" : "d";
			}
			if ((isTop && y === 1) || (isLeft && x === 1)) return "e";
			if (drift(x, y, salt) > 0.82) return "c";
			return tone === 0 ? "a" : "b";
		})
		.tile();
}

/** The steps of the way in, across or along. */
function drawSteps(isAcross: boolean): Grid {
	return new Sketch()
		.each((x, y) => {
			let along = (isAcross ? x : y) % 11;
			if (along === 0) return "0";
			return band(
				along,
				[
					[3, "h"],
					[9, "u"],
				],
				"v",
			);
		})
		.tile();
}

/** The foot of what stands on a heap of salt: its key, or null over it and "." under it. */
function footAt(x: number, y: number, dip: number, top: number): string | null {
	let foot = TILE * 2 - 3 - Math.round(((x - 15.5) / 15) ** 2 * dip);
	if (y > foot) return ".";
	if (y === foot) return "0";
	return y > top ? saltKey(x, y) : null;
}

/** The shaft of a pillar, with its joints and its light from the left. */
function shaftAt(x: number, y: number): string {
	let bend = Math.round(((x - 15.5) / 10) ** 2 * -2);
	for (let joint of [27, 41]) {
		if (y === joint + bend) return "0";
		if (y === joint + bend + 1) return x < 18 ? "A" : "C";
	}
	return band(
		(x - 5) / 21,
		[
			[0.16, "A"],
			[0.45, "B"],
			[0.72, "C"],
		],
		"D",
	);
}

/** A broken pillar with a crust of salt on top. */
function drawPillar(): Sketch {
	return new Sketch(TILE * 2).each((x, y) => {
		if (x < 1 || x > 30) return null;
		let heap = 52 + Math.round(Math.abs(x - 15.5) * 0.35 + Math.sin(x) * 0.8);
		let foot = footAt(x, y, 5, heap);
		if (foot !== null) return foot === "." ? null : foot;
		if (y === heap) return "0";
		if (x < 5 || x > 26) return null;
		if (x === 5 || x === 26) return y > 6 ? "0" : null;
		let top = 3 + Math.round(((x - 15.5) / 10) ** 2 * 3);
		if (y < top) return null;
		let crust = 13 + Math.round(Math.sin(x * 0.9) * 2.5);
		if (y === top || y === crust) return "0";
		if (y < crust) {
			return band(
				y,
				[
					[7, "g"],
					[crust - 2, "h"],
				],
				"u",
			);
		}
		return shaftAt(x, y);
	});
}

/** The points of a crystal from the closest one back: their middle, half their width, how tall and how leaning. */
const POINTS = [
	[18, 4.5, 12.8, 0.05],
	[6, 4.5, 14.4, -0.3],
	[22, 6, 30.4, 0.2],
	[13, 7.5, 49.6, 0.06],
] as const;

/** Crystals of salt as tall as a person on a heap of it, leaning to one side or the other. */
function drawCrystal(isTurned: boolean): Sketch {
	return new Sketch(TILE * 2).each((column, y) => {
		let x = isTurned ? TILE - 1 - column : column;
		let foot = footAt(x, y, 6, 54 + Math.round(Math.abs(x - 15.5) * 0.3));
		if (foot !== null) return foot === "." ? null : foot;
		let up = 57 - y;
		if (up < 0) return null;
		for (let [middle, half, tall, lean] of POINTS) {
			let wide = Math.min(half, (tall - up) * 0.75);
			let across = x - middle - up * lean;
			if (up > tall || Math.abs(across) > wide) continue;
			if (Math.abs(across) > wide - 1.1) return "0";
			if (across < -wide * 0.35) return "g";
			return across < wide * 0.3 || tall - up < half ? "h" : "u";
		}
		return null;
	});
}

/** The dark past the walls, with a few lost sparks. */
function drawBeyond(sparks: number): Grid {
	return new Sketch()
		.each((x, y) => (sparks > 0 && grain(x >> 1, y >> 1, sparks + 20) > 0.988 ? "Y" : "X"))
		.tile();
}

/** Bits of salt on the floor. */
const CUBE = [".gg.", "ghhu", "hhuv", ".uv."];
const HEAP = [".gh..", "ghhhu", ".uuv."];
const SHARD = ["..g.", ".gh.", ".ghu", "ghhu", "0uv0"];
const CRUMB = [".g", "hu"];

/** Every tile of the lair, by the names any room of the dungeon asks for. */
export function drawLairTiles(): TileSet {
	return {
		...nameSlabs(drawSlab),
		"step-v": drawSteps(false),
		"step-h": drawSteps(true),
		...nameMarks(
			"crack",
			[0, 1, 2, 3].map((index) => DUNGEON_TILES[`crack-${index}`]!),
		),
		...nameMarks("moss", [
			drawScatter([
				[SHARD, 5, 6],
				[HEAP, 11, 9],
				[CUBE, 2, 13],
			]),
			drawScatter([
				[HEAP, 18, 19],
				[SHARD, 13, 21],
			]),
			drawScatter([
				[CUBE, 6, 24],
				[HEAP, 20, 23],
			]),
		]),
		...nameMarks("chips", [
			drawScatter([[HEAP, 7, 9]]),
			drawScatter([[CUBE, 19, 21]]),
			drawScatter([
				[CRUMB, 9, 11],
				[CRUMB, 17, 24],
			]),
		]),
		...SHADOWS,
		...drawWalls(SKIN),
		...halves("face-0", drawFace()),
		...halves("face-1", drawFace()),
		...halves("face-2", drawFace(true)),
		...halves("face-3", drawFace(true)),
		...halves("post", drawFace()),
		...halves("niche", drawFace()),
		"cap-0": drawBeyond(0),
		"cap-1": drawBeyond(1),
		"cap-2": drawBeyond(2),
		"cap-3": flip(drawBeyond(2)),
		...halves("pillar", drawPillar()),
		...halves("crystal-left", drawCrystal(false)),
		...halves("crystal-right", drawCrystal(true)),
	};
}
