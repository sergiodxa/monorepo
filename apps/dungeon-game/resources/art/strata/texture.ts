/**
 * What the strata share to draw their stone, earth and ice: soft noise that repeats on every tile,
 * patches with a rim, things scattered on a floor, and the marks a stratum leaves on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { grain, Sketch, TILE } from "../sketch";
import { flip } from "../sprite";
import { DUNGEON_TILES } from "../tiles";

/** The space between two points the noise is decided at, in pixels. */
const STEP = 8;

/** Where a value between two points is, with no corners at either. */
function ease(share: number): number {
	return share * share * (3 - 2 * share);
}

/**
 * Soft noise from 0 to 1 over a tile. Its border is the same for every salt, so any two tiles made of
 * it join without a seam, and only their middle differs.
 */
export function drift(x: number, y: number, salt = 0): number {
	let points = TILE / STEP;
	let at = (column: number, row: number) => {
		let [across, down] = [column % points, row % points];
		let isBorder = across === 0 || down === 0;
		return isBorder ? 0.4 + grain(across, down, 501) * 0.14 : grain(across, down, 501 + salt);
	};
	let [column, row] = [Math.floor(x / STEP), Math.floor(y / STEP)];
	let [across, down] = [ease((x % STEP) / STEP), ease((y % STEP) / STEP)];
	let mix = (one: number, other: number, share: number) => one + (other - one) * share;
	return mix(
		mix(at(column, row), at(column + 1, row), across),
		mix(at(column, row + 1), at(column + 1, row + 1), across),
		down,
	);
}

/** Soft noise from 0 to 1 that repeats every two tiles, for what covers a wide stretch of floor. */
export function swell(x: number, y: number, salt = 0): number {
	let points = (TILE * 2) / STEP;
	let at = (column: number, row: number) => grain(column % points, row % points, 601 + salt);
	let [column, row] = [Math.floor(x / STEP), Math.floor(y / STEP)];
	let [across, down] = [ease((x % STEP) / STEP), ease((y % STEP) / STEP)];
	let mix = (one: number, other: number, share: number) => one + (other - one) * share;
	return mix(
		mix(at(column, row), at(column + 1, row), across),
		mix(at(column, row + 1), at(column + 1, row + 1), across),
		down,
	);
}

/** A round patch of something: its center and its half sizes. */
export type Blob = readonly [x: number, y: number, across: number, down: number];

/** Whether a pixel is inside some patches with a ragged edge; slack asks for pixels further in. */
export function isWithin(
	blobs: ReadonlyArray<Blob>,
	x: number,
	y: number,
	salt: number,
	slack = 0,
): boolean {
	return blobs.some(([cx, cy, across, down]) => {
		let reach = ((x - cx) / across) ** 2 + ((y - cy) / down) ** 2;
		return reach + (grain(x, y, salt) - 0.5) * 0.6 + slack < 1;
	});
}

/** Something that covers the floor in patches: lit where it faces the light, dark at its far rim. */
export function drawPatch(blobs: ReadonlyArray<Blob>, keys: string, salt: number): Grid {
	let [light, body, dark] = keys as unknown as [string, string, string];
	return new Sketch()
		.each((x, y) => {
			if (!isWithin(blobs, x, y, salt)) return null;
			if (!isWithin(blobs, x, y + 1, salt) || !isWithin(blobs, x + 1, y, salt)) return dark;
			let tuft = grain(x >> 1, y, salt + 4);
			if (tuft > 0.66 && isWithin(blobs, x, y, salt, 0.25)) return light;
			return tuft < 0.16 ? dark : body;
		})
		.tile();
}

/** Small drawings left on a tile, each by its upper left corner. */
export function drawScatter(
	pieces: ReadonlyArray<readonly [piece: Grid, x: number, y: number]>,
): Grid {
	let sketch = new Sketch();
	for (let [piece, x, y] of pieces) sketch.stamp(piece, x, y);
	return sketch.tile();
}

/** Writes some keys of a grid as others. */
export function rekey(grid: Grid, keys: Readonly<Record<string, string>>): string[] {
	return grid.map((row) =>
		Array.from(row)
			.map((key) => keys[key] ?? key)
			.join(""),
	);
}

/** Names the marks of a floor, each followed by the ones turned around, as a room asks for them. */
export function nameMarks(kind: string, marks: ReadonlyArray<Grid>): Record<string, Grid> {
	let all = [...marks, ...marks.map((mark) => flip(mark))];
	return Object.fromEntries(all.map((mark, index) => [`${kind}-${index}`, mark]));
}

/** The shapes a floor is cut in, by the sides where a slab ends. */
const SHAPES = {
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

/** The name of a shape of slab. */
export type SlabShape = keyof typeof SHAPES;

/** Draws every slab of a floor in its two tones, with a different salt for each one. */
export function nameSlabs(
	draw: (sides: string, tone: 0 | 1, salt: number, shape: SlabShape) => Grid,
): Record<string, Grid> {
	return Object.fromEntries(
		Object.entries(SHAPES).flatMap(([shape, sides], index) =>
			([0, 1] as const).map((tone) => [
				`slab-${shape}-${tone}`,
				draw(sides, tone, index * 2 + tone + 1, shape as SlabShape),
			]),
		),
	);
}

/** How far a pixel is from the closest edge of a slab on its lit sides, and on its shaded ones. */
export function edgesOf(sides: string, x: number, y: number): { lit: number; shaded: number } {
	return {
		lit: Math.min(sides.includes("n") ? y : TILE, sides.includes("w") ? x : TILE),
		shaded: Math.min(
			sides.includes("s") ? TILE - 1 - y : TILE,
			sides.includes("e") ? TILE - 1 - x : TILE,
		),
	};
}

/** The colors every stratum keeps: its outline and the shadows on its floor. */
export const SHADES: Palette = { 0: "#14111d", s: "#0a081844", S: "#0a08187a" };

/** The shadows of the walls and the pillars, the same on every floor. */
export const SHADOWS: TileSet = Object.fromEntries(
	["shade-n", "shade-w", "shade-pillar"].map((name) => [name, DUNGEON_TILES[name]!]),
);
