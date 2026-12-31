/**
 * What time leaves on a floor, drawn over any slab, and the shadows of the walls on it. The strata draw them on
 * their own floors too, each with its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { Sketch, TILE, grain } from "../sketch";
import { flip } from "../sprite";

import { VARIANTS } from "./names";

/** A crack as a line of steps from a point: dark at its bottom, lit on its lower lip. */
function drawCrack(
	x: number,
	y: number,
	path: string,
	branch?: readonly [at: number, path: string],
): string[] {
	let sketch = new Sketch();
	let walk = (left: number, top: number, steps: string, from = 0): void => {
		let [column, row] = [left, top];
		Array.from(steps).forEach((step, index) => {
			let isEnd = index > steps.length - 4;
			sketch.fill(column + 1, row + 1, 1, 1, "b");
			sketch.fill(column, row, !isEnd && (index + from) % 5 < 2 ? 2 : 1, 1, "d");
			if (branch !== undefined && from === 0 && index === branch[0])
				walk(column, row, branch[1], 1);
			if ("r93".includes(step)) column += 1;
			if ("l1".includes(step)) column -= 1;
			row += step === "r" || step === "l" ? 0 : 1;
		});
	};
	walk(x, y, path);
	return sketch.tile();
}

/** Moss growing in a patch: a dark rim, a body, and lit tufts that lean to the light. */
function drawMoss(
	blobs: ReadonlyArray<readonly [x: number, y: number, rx: number, ry: number]>,
	salt: number,
): string[] {
	let inside = (x: number, y: number, slack = 0) =>
		blobs.some(([cx, cy, rx, ry]) => {
			let reach = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
			return reach + (grain(x, y, salt) - 0.5) * 0.7 + slack < 1;
		});
	return new Sketch()
		.each((x, y) => {
			if (!inside(x, y)) return null;
			if (!inside(x, y + 1) || !inside(x + 1, y)) return "M";
			let tuft = grain(x >> 1, y, salt + 4);
			if (tuft > 0.68 && inside(x, y, 0.25)) return "n";
			return tuft < 0.2 ? "M" : "m";
		})
		.tile();
}

/** Pebbles broken off a slab, each lit on top and with its own shadow. */
function drawChips(
	places: ReadonlyArray<readonly [x: number, y: number, size: 1 | 2 | 3]>,
): string[] {
	let sketch = new Sketch();
	for (let [x, y, size] of places) {
		if (size === 1) sketch.stamp(["f", "d"], x, y);
		if (size === 2) sketch.stamp(["fb.", "bcd", ".dd"], x, y);
		if (size === 3) sketch.stamp([".ff..", "fbbc.", "bbccd", ".cddd"], x, y);
	}
	return sketch.tile();
}

/** The cracks of a floor, before a room turns some of them around. */
export const CRACKS: ReadonlyArray<Grid> = [
	drawCrack(8, 5, "33r3223r332r3322333", [8, "1122l12"]),
	drawCrack(24, 6, "11l1221ll11221l12", [6, "3322r3"]),
	drawCrack(3, 2, "3r332r3r3322r", [5, "221122"]),
	drawCrack(16, 1, "2212233221122332212", [9, "r3r3322"]),
];

/** The shadows of the walls and the pillars, the same on every floor. */
export const SHADOWS: TileSet = {
	"shade-n": new Sketch()
		.fill(0, 0, TILE, 4, "S")
		.fill(0, 4, TILE, 5, "s")
		.each((x, y) => (y === 9 && x % 2 === 0 ? "s" : null))
		.tile(),
	"shade-w": new Sketch()
		.fill(0, 0, 5, TILE, "s")
		.each((x, y) => (x === 5 && y % 2 === 0 ? "s" : null))
		.tile(),
	"shade-pillar": new Sketch()
		.fill(2, 0, 30, 4, "S")
		.fill(4, 4, 27, 3, "s")
		.fill(6, 7, 23, 1, "s")
		.tile(),
};

/** What time leaves on a floor, drawn over any slab. */
export const FLOOR_DECALS: TileSet = {
	...Object.fromEntries(CRACKS.map((crack, index) => [`crack-${index}`, crack])),
	"moss-0": drawMoss(
		[
			[2, 2, 9, 5],
			[3, 8, 4, 5],
			[13, 1, 5, 2.4],
		],
		1,
	),
	"moss-1": drawMoss(
		[
			[17, 20, 6, 3.4],
			[23, 22, 4, 2.6],
			[11, 23, 2.4, 1.6],
		],
		2,
	),
	"moss-2": drawMoss(
		[
			[4, 31, 5, 4.4],
			[12, 31, 4, 2.2],
			[20, 31, 5, 3.6],
			[26, 31.5, 3, 1.8],
		],
		3,
	),
	"chips-0": drawChips([
		[8, 10, 2],
		[18, 18, 3],
		[24, 16, 1],
	]),
	"chips-1": drawChips([
		[6, 20, 3],
		[22, 8, 2],
		[13, 24, 1],
	]),
	"chips-2": drawChips([
		[10, 8, 1],
		[20, 14, 1],
		[14, 22, 2],
		[23, 23, 1],
	]),
	...SHADOWS,
};

/** The marks of a floor, each one also mirrored so a room rarely repeats one. */
const MARKS = Object.entries(FLOOR_DECALS).filter(([name]) => !name.startsWith("shade"));

/** The marks turned around, numbered after the ones they mirror. */
export function mirrorMarks(): Record<string, Grid> {
	return Object.fromEntries(
		MARKS.map(([name, grid]) => {
			let [kind, index] = name.split("-") as ["crack" | "moss" | "chips", string];
			return [`${kind}-${Number(index) + VARIANTS[kind] / 2}`, flip(grid)];
		}),
	);
}
