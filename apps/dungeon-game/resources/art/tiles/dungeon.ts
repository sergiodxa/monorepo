/**
 * The tiles of the caves: slabs, bricks, pillars and what is past the walls, all in one set of colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../tileset";

import { Sketch, TILE, band, grain } from "../sketch";
import { familyOf } from "../tileset";

import type { Skin } from "./walls";

import { FLOOR_DECALS, mirrorMarks } from "./marks";
import { DUNGEON_PALETTES } from "./palettes";
import { VEINS } from "./veins";
import { CAPS, drawJamb, drawTurn, drawWalls, pair } from "./walls";

/** The shapes of a slab, by the sides where it ends: whole, halves, and quarters of a large one. */
const SLABS = {
	single: "nesw",
	"wide-w": "nsw",
	"wide-e": "nse",
	"tall-n": "new",
	"tall-s": "sew",
	"large-nw": "nw",
	"large-ne": "ne",
	"large-sw": "sw",
	"large-se": "se",
} as const;

/** Part of a slab: a lit bevel where it begins, a worn one where it ends, and grain in between. */
function drawSlab(sides: string, tone: number): string[] {
	let [north, east, south, west] = ["n", "e", "s", "w"].map((side) => sides.includes(side));
	let [base, patch] = tone === 0 ? ["a", "e"] : ["e", "a"];
	let salt = tone + sides.length * 3 + sides.charCodeAt(0);
	let sketch = new Sketch().each((x, y) => {
		let chance = grain(x, y, salt);
		if (chance > 0.992) return "b";
		if (chance < 0.014) return "c";
		return grain(x >> 2, y >> 1, salt + 9) > 0.9 ? patch : base;
	});
	if (south) {
		sketch.fill(0, 28, TILE, 1, base).fill(0, 29, TILE, 1, "c").fill(0, 30, TILE, 2, "d");
	}
	if (east) sketch.fill(29, 0, 1, TILE, "c").fill(30, 0, 2, TILE, "d");
	if (north) sketch.fill(0, 0, TILE, 1, "f").fill(0, 1, TILE, 1, "b");
	if (west) sketch.fill(0, 0, 1, TILE, "f").fill(1, 0, 1, TILE, "b");
	if (south) sketch.fill(0, 30, TILE, 2, "d");
	if (east) sketch.fill(30, 0, 2, TILE, "d");
	if (north && west) sketch.fill(0, 0, 2, 1, "d").fill(0, 1, 1, 1, "d").fill(1, 1, 1, 1, "f");
	if (north && east) sketch.fill(28, 0, 2, 1, "c").fill(29, 0, 1, 2, "d");
	if (south && west) sketch.fill(0, 28, 1, 2, "d").fill(1, 29, 1, 1, "d");
	if (south && east) sketch.fill(28, 29, 2, 1, "d").fill(29, 28, 1, 2, "d");
	return sketch.tile();
}

/** Two steps across a doorway, seen while walking up or down, or turned on their side. */
function drawStep(turned: boolean): string[] {
	let keys = "fbaaaaaaeeeeeccd";
	return new Sketch()
		.each((x, y) => {
			let across = turned ? x : y;
			let key = keys[across % 16]!;
			let chance = grain(x, y, 21);
			if (key !== "a" && key !== "e") return key;
			return band(
				chance,
				[
					[0.05, "c"],
					[0.97, key],
				],
				"b",
			);
		})
		.tile();
}

/** Bricks laid in rows of sixteen pixels: beveled, chipped at some corners, with grained faces. */
function brickAt(x: number, y: number, tones: Readonly<Record<string, string>> = {}): string {
	let course = Math.floor(y / 16);
	let shifted = x + (course % 2) * 16;
	let across = shifted % TILE;
	let down = y % 16;
	let salt = course * 7 + 3;
	let isChipped = grain(course, Math.floor(shifted / TILE), 5) > 0.4;
	if (down >= 14 || across >= 30) return down === 15 || across === 31 ? "E" : "0";
	if (isChipped && across + down > 39) return "E";
	if (down === 0 && (across === 0 || across === 29)) return "D";
	if (down === 0) return "A";
	if (down === 13 || across === 29) return "E";
	if (across === 0 || (down === 1 && across < 27)) return "B";
	if (down === 12 || across === 28) return "D";
	let base = tones[course] ?? "C";
	let chance = grain(x, y, salt);
	if (chance > 0.985) return "B";
	if (chance < 0.028) return "D";
	return grain(x >> 2, y >> 1, salt) > 0.88 && base === "C" ? "D" : base;
}

/** The face of the far wall, two tiles high: the shadow of its trim, three courses and a plinth. */
function drawFace(tones: Readonly<Record<string, string>> = {}): Sketch {
	let plinth = "0EATBBBBCCCDDE00";
	return new Sketch(TILE * 2)
		.each((x, y) => {
			if (y < 48) return brickAt(x, y, tones);
			let key = plinth[y - 48]!;
			if (y > 50 && y < 62 && x === 31) return "E";
			if (y > 50 && y < 61 && x === 0) return "A";
			return key === "B" && grain(x, y, 8) < 0.07 ? "C" : key;
		})
		.fill(0, 0, TILE, 3, "0")
		.fill(0, 3, TILE, 2, "E")
		.fill(0, 5, TILE, 1, "D");
}

/** A face with a buttress that stands out of it. */
function drawPost(): Sketch {
	let shaft = "0AABBBCCCCCCCCCCCDDDE0";
	let block = (sketch: Sketch, top: number, height: number) =>
		sketch
			.fill(2, top, 28, height, "0")
			.fill(3, top + 1, 26, height - 2, "B")
			.fill(3, top + 1, 26, 1, "T")
			.fill(3, top + 2, 1, height - 4, "A")
			.fill(4, top + 4, 24, height - 6, "C")
			.fill(26, top + 2, 3, height - 3, "D")
			.fill(3, top + height - 2, 26, 1, "D");
	let sketch = drawFace().each((x, y) => {
		let key = shaft[x - 5];
		if (key === undefined || key !== "C") return key ?? null;
		let chance = grain(x, y, 31);
		return band(
			chance,
			[
				[0.06, "D"],
				[0.95, "C"],
			],
			"B",
		);
	});
	for (let y of [31, 46]) sketch.fill(6, y, 20, 1, "0").fill(6, y + 1, 18, 1, "A");
	sketch.fill(6, 17, 20, 3, "E");
	block(sketch, 4, 13);
	return block(sketch, 48, 16);
}

/** An arched niche with a skull somebody left in it, between a ring of cut stones. */
function drawNiche(): Sketch {
	let skull = [
		"....00000....",
		"..00TTTAA00..",
		".0TTTTAAAAB0.",
		"0TTTAAAAAABB0",
		"0TAAAAAAAABB0",
		"0A000AA000BB0",
		"0A000AA000BC0",
		"0AA0AAAA0BBC0",
		".0AAA00ABBC0.",
		"..0AAAABBC0..",
		"..0A0A0B0C0..",
		"..0A0A0B0C0..",
		"...0000000...",
	];
	let edge = (y: number) => (y < 24 ? Math.sqrt(Math.max(0, 1 - ((24 - y) / 13) ** 2)) * 9 : 9);
	return drawFace()
		.each((x, y) => {
			let away = Math.abs(x - 15.5);
			if (y < 8 || y > 44) return null;
			let hole = edge(y);
			let ring = y < 25 ? Math.sqrt(Math.max(0, 1 - ((25 - y) / 17) ** 2)) * 13.5 : 13.5;
			if (y >= 41) {
				if (away > 14) return null;
				if (y === 41) return "T";
				if (y === 44) return "0";
				return x > 27 ? "D" : "B";
			}
			if (y > 11 && away < hole) {
				let isShade = y < 16 || x < 9;
				if (isShade) return "0";
				return grain(x, y, 3) > 0.9 ? "J" : "Z";
			}
			if (away >= ring + 1) return null;
			if (away >= ring || (y > 10 && away < hole + 1)) return "0";
			let turn = y < 25 ? Math.floor(Math.atan2(25 - y, x - 15.5) * 3.2) : Math.floor(y / 6);
			let next =
				y < 25 ? Math.floor(Math.atan2(24.2 - y, x - 14.6) * 3.2) : Math.floor((y + 1) / 6);
			if (turn !== next) return "E";
			let [outer, inner] = x < 15 ? ["T", "A"] : ["D", "C"];
			return away > ring - 2 ? outer! : inner!;
		})
		.stamp(skull, 9, 28);
}

/** The face of a side wall, by the distance from the floor and the place along the wall. */
function sideAt(distance: number, along: number): string {
	let joint = along % 16;
	if (distance > 6 && joint >= 14) return joint === 15 ? "J" : "0";
	if (distance > 6 && distance < 16 && joint === 0) return "G";
	let key = "00GGGIJHHHHHHHHIJ0"[distance]!;
	return key === "H" && grain(distance, along, 12) < 0.08 ? "I" : key;
}

const STONE: Skin = {
	face: drawFace,
	side: sideAt,
	trim: "0TTUUUVV00",
	skirting: { face: 0, trim: 0 },
};

/**
 * A column a tile and a half high, a square of stone at its head and at its foot. The upper tile holds
 * what stands taller than its place, so a figure passes behind it.
 */
function drawPillar(): Sketch {
	let shaft = "0AAABBCCCCCCCDDDE0";
	let slab = (sketch: Sketch, top: number, height: number, rise: number) =>
		sketch
			.fill(1, top, 30, height, "0")
			.fill(0, top + 1, TILE, height - 2, "0")
			.fill(1, top + 1, 30, rise, "B")
			.fill(1, top + 1, 30, 1, "T")
			.fill(1, top + 1, 1, rise, "T")
			.fill(1, top + 1 + rise, 30, 1, "T")
			.fill(1, top + 2 + rise, 30, height - 3 - rise, "C")
			.fill(1, top + 2 + rise, 3, height - 3 - rise, "A")
			.fill(26, top + 2 + rise, 5, height - 3 - rise, "D")
			.fill(1, top + height - 2, 30, 1, "E");
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		if (y < 28 || y > 53) return null;
		let key = shaft[x - 7];
		if (key !== "C" && key !== "B") return key ?? null;
		return grain(x, y, 17) < 0.06 ? "D" : key;
	});
	sketch.fill(8, 28, 16, 4, "E").fill(8, 32, 16, 1, "D");
	sketch.fill(8, 42, 16, 1, "0").fill(8, 43, 14, 1, "A");
	slab(sketch, 6, 24, 13);
	sketch.fill(7, 10, 18, 7, "D").fill(8, 11, 17, 6, "C").fill(8, 16, 17, 1, "B");
	sketch.each((x, y) => {
		let isTop = y > 7 && y < 19 && x > 1 && x < 30;
		return isTop && grain(x, y, 23) < 0.05 ? "C" : null;
	});
	return slab(sketch, 51, 13, 3);
}

/** The dungeon's tiles, in its first set of colors. */
export const DUNGEON: Family = familyOf(
	{
		...Object.fromEntries(
			Object.entries(SLABS).flatMap(([name, sides]) => [
				[`slab-${name}-0`, drawSlab(sides, 0)],
				[`slab-${name}-1`, drawSlab(sides, 1)],
			]),
		),
		"step-v": drawStep(false),
		"step-h": drawStep(true),
		...FLOOR_DECALS,
		...mirrorMarks(),
		...pair("face-0", drawFace()),
		...pair("face-1", drawFace({ 0: "B" }).stamp(["DE...", "BDE..", "..DEE", "...BD"], 9, 37)),
		...pair(
			"face-2",
			drawFace({ 2: "D" }).stamp(["0...", "E0..", "BE0.", ".E0.", "..E0", "..B0", "...0"], 19, 17),
		),
		...pair(
			"face-3",
			drawFace().stamp(
				[
					"..nn.m.nm.",
					"nnmmmmmmmm",
					"mnmmMmmMmM",
					".mmM.mM.M.",
					".mM..mM...",
					"..m...M...",
					"..M.......",
				],
				4,
				48,
			),
		),
		...pair("post", drawPost()),
		...pair("niche", drawNiche()),
		...pair("turn-w", drawTurn(STONE, false)),
		...pair("turn-e", drawTurn(STONE, true)),
		...pair("jamb-w", drawJamb(STONE, false)),
		...pair("jamb-e", drawJamb(STONE, true)),
		...drawWalls(STONE),
		...pair("pillar", drawPillar()),
		...CAPS,
		...VEINS,
	},
	DUNGEON_PALETTES[0]!,
);
