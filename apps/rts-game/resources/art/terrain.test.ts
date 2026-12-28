/**
 * Checks the ground of the map: two squares meet without a line, and water shows where the map has it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Plot } from "./terrain";

import { paintPlot } from "./terrain";

const SIDE = 4;
const SEAM = 1.5;
const WIDE = SIDE * 64 + SEAM * 2;
const TALL = SIDE * 32 + SEAM * 2;

/** Paints a square of a map that is grass to the left of a tile and water from it on. */
function painted(left: number, shore: number): Uint8ClampedArray {
	let data = new Uint8ClampedArray(WIDE * TALL * 4);
	let plot: Plot = {
		left,
		top: 0,
		side: SIDE,
		scale: 1,
		seam: SEAM,
		base: 0,
		lands: [
			{ colors: ["#6f8f3f", "#7d9d49", "#5f7e36"], isLiquid: false, isRocky: false },
			{ colors: ["#3d7ea6", "#4a90b8", "#326c91"], isLiquid: true, isRocky: false },
		],
		landAt: (x) => (x >= shore ? 1 : 0),
	};
	for (let _ of paintPlot(plot, data, WIDE, TALL)) continue;
	return data;
}

test("a place looks the same on the two squares that share it", () => {
	let [one, next] = [painted(0, 3), painted(SIDE, 3)];
	/** The next square is half a square to the right and half down. */
	let [dx, dy] = [SIDE * 32, SIDE * 16];
	let shared = 0;
	for (let y = 0; y < TALL - dy; y++) {
		for (let x = 0; x < WIDE - dx; x++) {
			let [a, b] = [((y + dy) * WIDE + x + dx) * 4, (y * WIDE + x) * 4];
			if (one[a + 3] === 0 || next[b + 3] === 0) continue;
			shared += 1;
			for (let part = 0; part < 3; part++) {
				expect(Math.abs(one[a + part]! - next[b + part]!)).toBeLessThanOrEqual(2);
			}
		}
	}
	expect(shared).toBeGreaterThan(SIDE * 32);
});

test("water is blue and grass is green", () => {
	let [grass, water] = [painted(0, 99), painted(0, -99)];
	let middle = (Math.floor(TALL / 2) * WIDE + Math.floor(WIDE / 2)) * 4;
	expect(grass[middle + 1]!).toBeGreaterThan(grass[middle + 2]!);
	expect(water[middle + 2]!).toBeGreaterThan(water[middle]!);
});
