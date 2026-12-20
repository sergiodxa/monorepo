/**
 * Tests for land height: the elevation layer reads as metres above sea level through the
 * world's step, the sea is water at sea level, and heights round to the nearest step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { TERRAIN } from "./catalog";
import { elevationAt, isSea, levelFor, MAX_ELEVATION_LEVEL, SEA_LEVEL } from "./elevation";

describe("elevationAt", () => {
	test("reads the layer in metres at the world's step", () => {
		let sim = createSmallWorld({ elevationStep: 3 });
		let point = { x: 2, y: 2 };
		sim.world.setTile("elevation", point, 7);

		expect(elevationAt(sim.world, point)).toBe(21);
	});

	test("defaults to two metres a step, up to 510 m", () => {
		let sim = createSmallWorld();
		let point = { x: 2, y: 2 };
		sim.world.setTile("elevation", point, MAX_ELEVATION_LEVEL);

		expect(sim.world.data.config.elevationStep).toBe(2);
		expect(elevationAt(sim.world, point)).toBe(510);
	});
});

describe("levelFor", () => {
	test("rounds metres to the nearest step and keeps it in the layer's range", () => {
		expect(levelFor(5, 2)).toBe(3);
		expect(levelFor(4.9, 2)).toBe(2);
		expect(levelFor(-8, 2)).toBe(0);
		expect(levelFor(10_000, 2)).toBe(MAX_ELEVATION_LEVEL);
	});
});

describe("isSea", () => {
	test("is water at sea level, and only that", () => {
		let sim = createSmallWorld();
		let point = { x: 2, y: 2 };
		sim.world.setTile("terrain", point, TERRAIN.water);
		sim.world.setTile("elevation", point, SEA_LEVEL);
		expect(isSea(sim.world, point)).toBe(true);

		sim.world.setTile("elevation", point, 4);
		expect(isSea(sim.world, point)).toBe(false);
		sim.world.setTile("terrain", point, TERRAIN.grass);
		sim.world.setTile("elevation", point, 0);
		expect(isSea(sim.world, point)).toBe(false);
	});
});
