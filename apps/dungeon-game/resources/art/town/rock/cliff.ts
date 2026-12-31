/**
 * The cliff the town leans on, in a pattern of tiles that repeats.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** How many tiles the pattern of each surface takes before it repeats. */
export const ROCK_REPEAT = { cliff: [4, 3], ledge: 4, slab: [3, 2] } as const;

/** The size of the pattern of the cliff, in pixels. */
const CLIFF = { width: TILE * 4, height: TILE * 3 } as const;

/** The crags of the cliff, by their middle and how much larger than the rest each one is. */
const CRAGS = [
	[14, 18, 9],
	[42, 6, 2],
	[63, 28, 7],
	[92, 12, 10],
	[118, 34, 4],
	[33, 48, 5],
	[8, 70, 3],
	[52, 74, 10],
	[82, 58, 1],
	[104, 78, 8],
	[126, 62, 2],
	[28, 90, 2],
	[74, 92, 3],
] as const;

/** The shortest way between two places of a pattern that repeats. */
export function apart(one: number, other: number, whole: number): number {
	let gap = (((one - other) % whole) + whole) % whole;
	return gap > whole / 2 ? gap - whole : gap;
}

/** A crag as seen from a pixel: how far its edge is, and on which side of its middle the pixel is. */
interface Crag {
	across: number;
	down: number;
	far: number;
	index: number;
}

/** The nearest crag to a pixel, and how far the edge of the next one is. */
function cragAt(x: number, y: number): { first: Crag; next: number } {
	let bend = Math.round(Math.sin((y / CLIFF.height) * Math.PI * 6) * 2);
	let first: Crag = { across: 0, down: 0, far: Infinity, index: 0 };
	let next = Infinity;
	for (let [index, [cx, cy, size]] of CRAGS.entries()) {
		let across = apart(x + bend, cx, CLIFF.width);
		let down = apart(y, cy, CLIFF.height);
		let far = Math.hypot(across, down * 0.6) + Math.abs(across) * 0.3 - size;
		if (far < first.far) {
			next = first.far;
			first = { across, down, far, index };
		} else if (far < next) next = far;
	}
	return { first, next };
}

/** A cliff of tall crags, each with a lit side, a dark one and a crack around it; farther is darker. */
function cliffAt(x: number, y: number, isFar: boolean): string {
	let { first, next } = cragAt(x, y);
	let edge = next - first.far;
	if (edge < 1.1) return isFar ? "8" : "Y";
	if (edge < 2.8 && first.across + first.down * 0.6 < 0) return isFar ? "W" : "U";
	let tone = grain(first.index, 1, 110) * 0.4 - 0.2;
	let rough = (grain(x >> 1, y >> 2, 111) - 0.5) * 0.35;
	let plane = first.across > 3 + first.down * 0.2 ? 0.45 : 0;
	let light = first.across / 26 + first.down / 48 + tone + rough + plane;
	if (isFar)
		return band(
			light,
			[
				[0, "W"],
				[0.75, "X"],
			],
			"Y",
		);
	return band(
		light,
		[
			[-0.35, "V"],
			[0.42, "W"],
			[1.05, "X"],
		],
		"Y",
	);
}

/** How far a broken edge moves at a place along it, the same at both ends of a tile. */
function brokenAt(along: number): number {
	let turn = (along / TILE) * Math.PI * 2;
	return Math.round(Math.sin(turn + 0.7) * 1.6 + Math.sin(turn * 3) * 1.2);
}

/** Every tile of the cliff: in the middle, at its foot, and on the side where it ends. */
function drawCliffs(): Record<string, Grid> {
	let tiles: Record<string, Grid> = {};
	let near = new Sketch(CLIFF.height, CLIFF.width).each((x, y) => cliffAt(x, y, false)).grid();
	let far = new Sketch(CLIFF.height, CLIFF.width).each((x, y) => cliffAt(x, y, true)).grid();
	for (let level of ["face", "far", "foot"] as const) {
		let crags = level === "far" ? far : near;
		for (let side of ["m", "w", "e"] as const) {
			let sketch = new Sketch(CLIFF.height, CLIFF.width).each((x, y) => {
				let [across, down] = [x % TILE, y % TILE];
				let lines: number[] = [];
				if (level === "foot") lines.push(TILE - 6 + brokenAt(across) - down);
				if (side === "w") lines.push(across - 4 + brokenAt(down));
				if (side === "e") lines.push(TILE - 5 + brokenAt(down) - across);
				let inside = Math.min(...lines, TILE);
				if (inside < 0) return level === "foot" && inside > -5 ? "_" : null;
				if (inside < 1.5) return "0";
				if (inside < 5 && side !== "w") return inside < 3 ? "8" : "T";
				return crags[y]![x]!;
			});
			Object.assign(tiles, sketch.cut(`cliff-${level}-${side}`));
		}
	}
	return tiles;
}

/** The grass of a ledge from its back, in the shadow of the cliff, to the tufts over its edge. */
function ledgeAt(x: number, y: number, edge: number): string | null {
	if (y < 3) return grain(x >> 1, y, 112) > 0.4 ? "8" : "T";
	if (y < 6) return "L";
	if (y < edge) return band(grain(x >> 1, y, 113), [[0.12, "b"]], y < 9 ? "K" : "c");
	let tuft = grain(x >> 1, 7, 114) * 6;
	if (y < edge + tuft) return grain(x, y, 115) > 0.5 ? "d" : "K";
	if (y < edge + tuft + 1.5) return "M";
	if (y < edge + tuft + 5) return "8";
	return y < edge + tuft + 9 ? "Y" : null;
}

/** A ledge with grass across the cliff, in tiles that repeat, and both of its ends. */
function drawLedges(): Record<string, Grid> {
	let whole = TILE * ROCK_REPEAT.ledge;
	let edgeOf = (x: number) =>
		15 + Math.round(Math.sin((x / whole) * Math.PI * 4) * 2 + Math.sin((x / whole) * Math.PI * 10));
	let middle = new Sketch(TILE, whole).each((x, y) => ledgeAt(x, y, edgeOf(x)));
	let end = (isLeft: boolean) =>
		new Sketch()
			.each((x, y) => {
				let along = isLeft ? x : TILE - 1 - x;
				let share = Math.min(1, along / 24) ** 0.6;
				let top = Math.round((1 - share) * 9);
				if (y < top || along < 2) return null;
				let edge = Math.round(4 + (edgeOf(isLeft ? 0 : whole - 1) - 4) * share);
				return ledgeAt(x, y, edge);
			})
			.tile();
	return { ...middle.cut("ledge"), "ledge-w": end(true), "ledge-e": end(false) };
}

/** The cliff by its place in the pattern, with its foot and its end. */
export const CLIFFS: Family = familyOf(drawCliffs(), TOWN_PALETTE);

/** The ledges with grass across the cliff, with both of their ends. */
export const LEDGES: Family = familyOf(drawLedges(), TOWN_PALETTE);
