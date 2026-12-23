/**
 * The deep aquifer's yield across the map: drawn the same from the same seed, never barren on
 * land, poorer by the sea, and read as full everywhere over an aquifer from an older save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { expect, test } from "vitest";

import type { Point } from "./geometry";

import {
	coastMetresAt,
	generateGroundwaterMap,
	groundwaterYieldAt,
	MIN_GROUNDWATER_YIELD,
} from "./groundwater";
import { aquifersFor, BUENOS_AIRES_AQUIFERS, wellAquifer } from "./hydrology";

/** A 4 km by 2 km map of 10 m tiles with the sea along its last 400 m. */
const WIDTH = 400;
const HEIGHT = 200;

/** Whether a tile of the test map is sea. */
function isSea(point: Point): boolean {
	return point.x >= 360;
}

test("draws the same grid from the same seed, and another from another", () => {
	let first = generateGroundwaterMap(WIDTH, HEIGHT, 10, isSea, createRandom("aquifer"));
	let again = generateGroundwaterMap(WIDTH, HEIGHT, 10, isSea, createRandom("aquifer"));
	let other = generateGroundwaterMap(WIDTH, HEIGHT, 10, isSea, createRandom("elsewhere"));

	expect(again).toEqual(first);
	expect(other.yields).not.toEqual(first.yields);
});

test("yields something on every land cell and nothing at sea", () => {
	let map = generateGroundwaterMap(WIDTH, HEIGHT, 10, isSea, createRandom("aquifer"));

	for (let row = 0; row < map.rows; row++) {
		for (let column = 0; column < map.columns; column++) {
			let index = row * map.columns + column;
			let x = column * map.cell + Math.floor(map.cell / 2);
			let share = map.yields[index] ?? NaN;
			if (isSea({ x, y: 0 })) expect(share).toBe(0);
			else expect(share).toBeGreaterThanOrEqual(MIN_GROUNDWATER_YIELD);
			expect(share).toBeLessThanOrEqual(1);
		}
	}
});

test("thins the aquifer towards the sea", () => {
	let shore: number[] = [];
	let inland: number[] = [];
	for (let seed = 0; seed < 20; seed++) {
		let map = generateGroundwaterMap(WIDTH, HEIGHT, 10, isSea, createRandom(`coast-${seed}`));
		let [aquifer] = aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, 100);
		if (aquifer === undefined) return expect.fail("no aquifer");
		aquifer.yields = map;
		shore.push(groundwaterYieldAt(aquifer, { x: 345, y: 100 }));
		inland.push(groundwaterYieldAt(aquifer, { x: 100, y: 100 }));
		expect(coastMetresAt(aquifer, { x: 345, y: 100 })).toBeLessThan(400);
	}
	let mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
	expect(mean(shore)).toBeLessThan(mean(inland) * 0.7);
});

test("reads full yield and no coast over an aquifer from before the grid", () => {
	let aquifer = wellAquifer(aquifersFor(BUENOS_AIRES_AQUIFERS, WIDTH, HEIGHT, 100));
	if (aquifer === undefined) return expect.fail("no aquifer");

	expect(groundwaterYieldAt(aquifer, { x: 10, y: 10 })).toBe(1);
	expect(coastMetresAt(aquifer, { x: 10, y: 10 })).toBeNull();
});
