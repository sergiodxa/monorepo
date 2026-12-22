/**
 * Tests for soil in play: a new world's soil follows its ground, filled and reclaimed land turns
 * to made ground, heavy buildings pay for deep foundations on weak soil and nothing extra on the
 * plateau, and open soil decides how much rain recharges the aquifer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Rect } from "./geometry";

import { BUILDING_TYPES, TERRAIN, VEGETATION } from "./catalog";
import { foundationCost } from "./commands";
import { rectTiles } from "./geometry";
import { SOIL, SOIL_CLASSES } from "./soil";
import { soakingTiles } from "./systems/hydrology";

/** A 3 by 3 patch away from the highway and the generated water. */
const AREA: Rect = { x: 3, y: 3, width: 3, height: 3 };

/** Gives every tile of `area` the soil `code`. */
function soil(sim: Simulation, area: Rect, code: number) {
	for (let tile of rectTiles(area)) sim.world.setTile("soil", tile, code);
}

describe("soil", () => {
	test("a new world has wet clay and silt beside its water and loess on high ground", () => {
		let sim = createSmallWorld();
		let codes = new Set<number>();
		let { width, height } = sim.world.data.config;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) codes.add(sim.world.layers.soil.get({ x, y }));
		}

		expect(codes.has(SOIL.loess)).toBe(true);
		expect(codes.has(SOIL.alluvial) || codes.has(SOIL.hydromorphic)).toBe(true);
	});

	test("filling land turns it to made ground; cutting keeps its soil", () => {
		let sim = createSmallWorld();
		for (let tile of rectTiles(AREA)) {
			sim.world.setTile("terrain", tile, TERRAIN.grass);
			sim.world.setTile("elevation", tile, 5);
			sim.world.setTile("vegetation", tile, VEGETATION.none);
		}
		soil(sim, AREA, SOIL.loess);
		let fill = { ...AREA, width: 1 };
		let cut = { ...AREA, x: AREA.x + 2, width: 1 };

		expect(
			isSuccess(sim.execute({ type: "grade", actor: sim.player, area: fill, elevation: 14 })),
		).toBe(true);
		expect(
			isSuccess(sim.execute({ type: "grade", actor: sim.player, area: cut, elevation: 6 })),
		).toBe(true);
		expect(sim.world.layers.soil.get(fill)).toBe(SOIL.madeGround);
		expect(sim.world.layers.soil.get(cut)).toBe(SOIL.loess);
	});

	test("an apartment block pays for piles on silt and nothing on loess; a house never", () => {
		let sim = createSmallWorld();
		let apartments = BUILDING_TYPES.apartments;
		let house = BUILDING_TYPES.house;
		if (apartments === undefined || house === undefined) throw new Error("missing types");
		let area = sim.world.data.config.tileSizeMeters ** 2 * 9;

		soil(sim, AREA, SOIL.loess);
		expect(foundationCost(sim.world, AREA, apartments.site)).toBe(0);
		soil(sim, AREA, SOIL.alluvial);
		expect(foundationCost(sim.world, AREA, apartments.site)).toBe(
			SOIL_CLASSES[SOIL.alluvial].foundationCost * area,
		);
		expect(foundationCost(sim.world, AREA, house.site)).toBe(0);
	});

	test("sand lets more rain soak in than loess, and wet clay less", () => {
		let sim = createSmallWorld();
		soil(sim, AREA, SOIL.loess);
		let loess = soakingTiles(sim.world);
		soil(sim, AREA, SOIL.sand);
		let sand = soakingTiles(sim.world);
		soil(sim, AREA, SOIL.hydromorphic);
		let clay = soakingTiles(sim.world);

		expect(sand).toBeGreaterThan(loess);
		expect(clay).toBeLessThan(loess);
	});
});
