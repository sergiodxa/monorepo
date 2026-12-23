/**
 * The ground of the town as 32 by 32 tiles: grass, dirt, cobbles and water, the edges where one meets
 * another, and the fences.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";

/** The key of a surface at a pixel, the same in every tile, so its tiles join without a seam. */
type Surface = (x: number, y: number) => string;

/** How many tiles there are of each surface and of what is scattered over the grass. */
export const TOWN_VARIANTS = {
	grass: 4,
	dirt: 3,
	cobbles: 3,
	flowers: 4,
	glint: 3,
} as const;

/** Plain grass: flat, with short strokes of a lighter and a darker green. */
function grassAt(x: number, y: number): string {
	return band(
		grain(x >> 1, y, 3),
		[
			[0.035, "b"],
			[0.075, "d"],
		],
		"c",
	);
}

/** A tuft of grass. */
const TUFT: Grid = ["a..a.", ".b.b.", "db.bd", ".ddd."];

/** A tile of grass with a few tufts, more of them in each variant. */
function drawGrass(variant: number): string[] {
	let sketch = new Sketch().each(grassAt);
	for (let tuft = 0; tuft < variant * 2; tuft++) {
		let x = Math.floor(grain(tuft, variant, 11) * 26);
		let y = Math.floor(grain(tuft, variant, 12) * 27);
		sketch.stamp(TUFT, x, y);
	}
	return sketch.tile();
}

/** Trodden earth, with its grain along the way. */
function dirtAt(x: number, y: number): string {
	return band(
		grain(x >> 2, y, 5),
		[
			[0.05, "e"],
			[0.11, "h"],
		],
		"f",
	);
}

/** A tile of dirt with pebbles. */
function drawDirt(variant: number): string[] {
	let sketch = new Sketch().each(dirtAt);
	for (let pebble = 0; pebble < variant * 2; pebble++) {
		let x = Math.floor(grain(pebble, variant, 21) * 28);
		let y = Math.floor(grain(pebble, variant, 22) * 28);
		sketch.stamp(["ll.", "mmn", ".ii"], x, y);
	}
	return sketch.tile();
}

/** The width of each stone in the four rows of cobbles, and how far each row is moved. */
const COURSES = [
	{ from: 0, widths: [9, 7, 9, 7] },
	{ from: 5, widths: [8, 9, 6, 9] },
	{ from: 2, widths: [7, 9, 9, 7] },
	{ from: 7, widths: [9, 6, 9, 8] },
] as const;

/** Rounded stones in rows; a salt changes which ones are lighter or darker. */
function cobbleAt(x: number, y: number, salt = 0): string {
	let row = Math.floor(y / 8) % 4;
	let course = COURSES[row]!;
	let along = (x - course.from + TILE) % TILE;
	let stone = 0;
	while (along >= course.widths[stone]!) along -= course.widths[stone++]!;
	let last = course.widths[stone]! - 1;
	let line = y % 8;
	if (line === 7 || along === last) return "o";
	let isCorner = (along === 0 || along === last - 1) && (line === 0 || line === 6);
	if (isCorner) return "o";
	if (line === 6) return "n";
	let tone = grain(stone, row, 31 + salt);
	if (line === 0) return tone > 0.3 ? "k" : "l";
	if (grain(x, y, 33) > 0.95) return "n";
	return band(
		tone,
		[
			[0.22, "m"],
			[0.84, "l"],
		],
		"k",
	);
}

/** Still water, lighter in short waves. */
function waterAt(x: number, y: number): string {
	let wave = Math.sin((x / TILE) * Math.PI * 4 + (y >> 2)) * 0.5 + 0.5;
	return y % 8 === 3 && wave > 0.72 ? "q" : band(grain(x >> 2, y >> 1, 41), [[0.12, "s"]], "r");
}

/** Sparks of light that move over the water. */
function drawGlint(frame: number): string[] {
	let sketch = new Sketch();
	for (let glint = 0; glint < 3; glint++) {
		let x = Math.floor(grain(glint, 1, 42) * 20) + frame * 2;
		let y = Math.floor(grain(glint, 2, 43) * 26) + 2;
		sketch.fill(x, y, 7 - frame * 2, 1, "p").fill(x + 2, y + 1, 3, 1, "q");
	}
	return sketch.tile();
}

/** How deep a surface goes over the next one along an edge; both ends agree, so edges join. */
function depthAt(along: number): number {
	let turn = (along / TILE) * Math.PI * 2;
	return 5 + Math.round(Math.sin(turn + 0.6) * 1.3 + Math.sin(turn * 3 + 1.9) * 1.2);
}

/** The sides of a tile, and how far a pixel is from each. */
const SIDES = {
	n: (_x: number, y: number) => y,
	e: (x: number, _y: number) => TILE - 1 - x,
	s: (_x: number, y: number) => TILE - 1 - y,
	w: (x: number, _y: number) => x,
} as const;

/** A side of a tile. */
export type TileSide = keyof typeof SIDES;

/** The corners, by the two sides that make them. */
export const CORNERS: ReadonlyArray<readonly [TileSide, TileSide]> = [
	["n", "e"],
	["s", "e"],
	["s", "w"],
	["n", "w"],
];

/** How far a pixel is inside a surface that comes from some sides; below zero it is outside. */
type Reach = (x: number, y: number) => number;

/** What an edge shows by how far a pixel is outside of the surface and the side it is on. */
type Rim = (past: number, side: TileSide) => string | null;

/** Draws the part of a surface that goes over a tile, and what it leaves on its rim. */
function drawEdge(surface: Surface, rim: Rim, side: TileSide, reach: Reach): string[] {
	return new Sketch()
		.each((x, y) => {
			let inside = reach(x, y);
			return inside > 0 ? surface(x, y) : rim(-inside, side);
		})
		.tile();
}

/**
 * The twelve edges of a surface that goes over another one: along each side, around each corner where
 * two sides meet, and the point where it only touches a corner.
 */
function edgesOf(name: string, surface: Surface, rim: Rim): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	for (let [side, distance] of Object.entries(SIDES) as [TileSide, Reach][]) {
		let along = (x: number, y: number) => (side === "n" || side === "s" ? x : y);
		tiles[`${name}-${side}`] = drawEdge(
			surface,
			rim,
			side,
			(x, y) => depthAt(along(x, y)) - distance(x, y),
		);
	}
	for (let [first, second] of CORNERS) {
		let around: Reach = (x, y) => {
			let [across, down] = [SIDES[second](x, y), SIDES[first](x, y)];
			let sides = Math.max(depthAt(x) - down, depthAt(y) - across);
			if (across > 14 || down > 14) return sides;
			return Math.max(sides, Math.round(Math.hypot(14 - across, 14 - down) - 9));
		};
		let touch: Reach = (x, y) =>
			Math.round(6.5 - Math.hypot(SIDES[second](x, y), SIDES[first](x, y)));
		tiles[`${name}-${first}${second}`] = drawEdge(surface, rim, first, around);
		tiles[`${name}-dot-${first}${second}`] = drawEdge(surface, rim, first, touch);
	}
	return tiles;
}

/** The rim of grass: a dark line, and its shadow where the light comes from behind it. */
function grassRim(past: number, side: TileSide): string | null {
	if (past < 1) return "K";
	return past < 3 && (side === "n" || side === "w") ? "_" : null;
}

/** The rim of a paved street: the side of its last stones. */
function stoneRim(past: number, side: TileSide): string | null {
	if (past < 1) return "n";
	return past < 2 && side !== "s" ? "i" : null;
}

/** The bank of the water: earth under the grass, deeper on the far side, and foam below. */
function bankRim(past: number, side: TileSide): string | null {
	let deep = side === "n" ? 8 : 2;
	if (past < 1) return "K";
	if (past < deep) return past < 3 ? "h" : "i";
	if (past < deep + 1) return "t";
	return past < deep + 2 ? "p" : null;
}

/** Flowers in a patch of grass, of one color each time. */
function drawFlowers(variant: number): string[] {
	let sketch = new Sketch();
	let petal = ["Q", "u", "R", "S"][variant]!;
	for (let flower = 0; flower < 7; flower++) {
		let x = Math.floor(grain(flower, variant, 51) * 25) + 1;
		let y = Math.floor(grain(flower, variant, 52) * 23) + 1;
		sketch.stamp(
			[".*.", "*o*", ".*.", ".K.", "KdK"].map((row) =>
				row.replaceAll("*", petal).replace("o", petal === "u" ? "v" : "u"),
			),
			x,
			y,
		);
	}
	return sketch.tile();
}

/** A fence by whether it goes on to its left, to its right, up and down. */
function drawFence(left: boolean, right: boolean, up: boolean, down: boolean): string[] {
	let sketch = new Sketch();
	let rail = (x: number, width: number) => {
		for (let y of [12, 20]) {
			sketch
				.fill(x, y - 1, width, 6, "0")
				.fill(x, y, width, 1, "E")
				.fill(x, y + 1, width, 2, "F");
			sketch.fill(x, y + 3, width, 1, "G");
		}
	};
	if (up)
		sketch
			.fill(13, 0, 6, 12, "0")
			.fill(14, 0, 1, 12, "E")
			.fill(15, 0, 2, 12, "F")
			.fill(17, 0, 1, 12, "G");
	if (left) rail(0, 14);
	if (right) rail(18, 14);
	if (down)
		sketch
			.fill(13, 24, 6, 8, "0")
			.fill(14, 24, 1, 8, "E")
			.fill(15, 24, 2, 8, "F")
			.fill(17, 24, 1, 8, "G");
	sketch.fill(10, 28, 14, 3, "_").fill(11, 5, 10, 24, "0").fill(12, 4, 8, 1, "0");
	sketch
		.fill(12, 6, 8, 22, "F")
		.fill(12, 6, 2, 22, "E")
		.fill(18, 6, 2, 22, "G")
		.fill(13, 5, 6, 1, "E");
	return sketch.tile();
}

/** Every way a fence can go on. */
function drawFences(): Record<string, Grid> {
	return Object.fromEntries(
		Array.from({ length: 16 }, (_, mask) => [
			`fence-${mask}`,
			drawFence((mask & 1) > 0, (mask & 2) > 0, (mask & 4) > 0, (mask & 8) > 0),
		]),
	);
}

/** Dressed stone in rows of eight pixels, the blocks of each row over the joints of the one below. */
export function ashlarAt(x: number, y: number, salt = 0): string {
	let row = Math.floor(y / 8);
	let along = (x + (row % 2) * 8) % 16;
	let line = y % 8;
	if (line === 7 || along === 15) return "Y";
	let block = grain(Math.floor((x + (row % 2) * 8) / 16) % 2, row % 4, 61 + salt);
	if (line === 0 || along === 0) return block > 0.5 ? "U" : "V";
	if (line === 6) return "X";
	if (grain(x, y, 62) > 0.96) return "X";
	return block > 0.68 ? "V" : "W";
}

/** The tiles of the ground. */
export const GROUND_TILES: TileSet = {
	...number("grass", TOWN_VARIANTS.grass, drawGrass),
	...number("dirt", TOWN_VARIANTS.dirt, drawDirt),
	...number("cobbles", TOWN_VARIANTS.cobbles, (salt) =>
		new Sketch().each((x, y) => cobbleAt(x, y, salt)).tile(),
	),
	water: new Sketch().each(waterAt).tile(),
	...number("glint", TOWN_VARIANTS.glint, drawGlint),
	...number("flowers", TOWN_VARIANTS.flowers, drawFlowers),
	...edgesOf("turf", grassAt, grassRim),
	...edgesOf("bank", grassAt, bankRim),
	...edgesOf("kerb", cobbleAt, stoneRim),
	...drawFences(),
};

/** Names the variants of a tile by their number. */
function number(name: string, count: number, draw: (index: number) => Grid): Record<string, Grid> {
	return Object.fromEntries(
		Array.from({ length: count }, (_, index) => [`${name}-${index}`, draw(index)]),
	);
}
