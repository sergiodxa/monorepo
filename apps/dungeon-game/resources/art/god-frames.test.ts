/**
 * The frames of the gods: each one is whole, and no two share the shape of their border or of their seal,
 * so a player who sees no color still tells them apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GodId } from "~/app/services/game/types";

import { GODS } from "~/app/services/game/types";

import type { Grid } from "./sprite";

import { rowsOf } from "./bitmap";
import { FRAME_TILE, GOD_FRAMES } from "./god-frames";

/** The keys a frame may use: the three of its light, the dark, and nothing. */
const KEYS = /^[bmdk.]+$/;

/** The letter of each color, which is its name. */
const LETTERS = { b: "b", m: "m", d: "d", k: "k" } as const;

/** The seal and the border of a god as rows of letters. */
function rowsFor(god: GodId): { seal: Grid; border: Grid } {
	let { border, seal } = GOD_FRAMES[god];
	return { seal: rowsOf(seal, LETTERS), border: rowsOf(border, LETTERS) };
}

/** The pixels a border takes, as text. */
function shapeOf(grid: Grid): string {
	return grid.map((row) => row.replaceAll(/[^.k]/g, "#").replaceAll("k", ".")).join("\n");
}

/** How many pixels two shapes do not share, over the rows of the taller one. */
function between(one: Grid, other: Grid): number {
	let count = 0;
	for (let y = 0; y < Math.max(one.length, other.length); y++) {
		for (let x = 0; x < FRAME_TILE; x++) {
			let [first, second] = [one, other].map((grid) => !".k".includes(grid[y]?.[x] ?? "."));
			if (first !== second) count += 1;
		}
	}
	return count;
}

describe.each(GODS)("the frame of %s", (god) => {
	let { border, seal } = rowsFor(god);

	test("is whole and fits in its corner", () => {
		expect(seal).toHaveLength(FRAME_TILE);
		expect(border.length).toBeLessThanOrEqual(FRAME_TILE);
		for (let row of [...seal, ...border]) {
			expect(row).toHaveLength(FRAME_TILE);
			expect(row).toMatch(KEYS);
		}
	});

	test("has a border and a sign no other god has", () => {
		for (let other of GODS) {
			if (other === god) continue;
			expect(between(border, rowsFor(other).border), other).toBeGreaterThan(20);
			expect(rowsFor(other).seal.join("\n"), other).not.toBe(seal.join("\n"));
			expect(shapeOf(rowsFor(other).border), other).not.toBe(shapeOf(border));
		}
	});
});
