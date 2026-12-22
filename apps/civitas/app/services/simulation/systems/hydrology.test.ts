/**
 * Tests for the hydrology system and water sources: the founding sets aquifers at their natural
 * heads and a river at its normal flow, wells draw the deep aquifer down and cost more power as
 * it falls, river intakes share what the river allows and Why? names a river running short, and a
 * dry month lowers the river.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "../engine";

import { DAY, HOUR, MONTH, YEAR } from "../calendar";
import { isSea, isWater } from "../elevation";
import { rectEdgeNeighbors } from "../geometry";
import { headOf, storageAtHead, wellAquifer } from "../hydrology";
import { SOIL, soilClass } from "../soil";

import { openTiles, soakingTiles } from "./hydrology";

/** The starter city with its generator and waterside pump. */
function starterCity(): Simulation {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

/** Turns the pump into a well, so the city's water comes from the deep aquifer. */
function drillInstead(sim: Simulation) {
	for (let building of sim.world.buildings()) {
		if (building.type === "waterPump") building.type = "well";
	}
}

/** The deep aquifer's head in metres. */
function deepHead(sim: Simulation): number {
	let aquifer = wellAquifer(sim.world.data.aquifers);
	if (aquifer === undefined) throw new Error("no aquifer under the map");
	return headOf(aquifer, sim.world.data.config.tileSizeMeters ** 2);
}

describe("hydrology", () => {
	test("a new world has its aquifers at their natural heads and a flowing river", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let [pampeano, puelche] = sim.world.data.aquifers;

		expect(pampeano?.kind).toBe("unconfined");
		expect(puelche?.kind).toBe("confined");
		expect(sim.world.data.river.flow).toBeGreaterThan(sim.world.data.river.allowance);
		expect(sim.world.data.river.allowance).toBeGreaterThan(0);
	});

	test("wells draw the deep aquifer down, and its water costs more power as it falls", () => {
		let still = starterCity();
		let pumping = starterCity();
		drillInstead(pumping);
		still.advanceTo(2 * YEAR);
		pumping.advanceTo(2 * YEAR);

		expect(deepHead(pumping)).toBeLessThan(deepHead(still));
		let lifted = pumping.world.data.stats.electricity.demand;
		let aquifer = wellAquifer(pumping.world.data.aquifers);
		if (aquifer === undefined) throw new Error("no aquifer under the map");
		let tileArea = pumping.world.data.config.tileSizeMeters ** 2;
		aquifer.storage = storageAtHead(aquifer, deepHead(pumping) - 20, tileArea);
		pumping.advanceTo(2 * YEAR + HOUR);
		expect(pumping.world.data.stats.electricity.demand).toBeGreaterThan(lifted);
	});

	test("a well whose aquifer is drawn down to its screen yields nothing", () => {
		let sim = starterCity();
		drillInstead(sim);
		let aquifer = wellAquifer(sim.world.data.aquifers);
		if (aquifer === undefined) throw new Error("no aquifer under the map");
		aquifer.storage = 0;
		sim.advanceTo(DAY);

		expect(sim.world.data.stats.water.produced).toBe(0);
	});

	test("a river intake takes only what the river allows; an estuary intake takes it all", () => {
		let sim = starterCity();
		let pump = sim.world.buildings().find((building) => building.type === "waterPump");
		if (pump === undefined) throw new Error("no pump in the starter city");
		let estuary = rectEdgeNeighbors(pump).some((tile) => isSea(sim.world, tile));
		sim.world.data.river = { flow: 100, allowance: 30 };
		sim.advanceTo(DAY);

		expect(sim.world.data.stats.water.produced).toBeCloseTo(estuary ? 150 : 30);
	});

	test("Why? names the river once intakes could take most of what it allows this month", () => {
		let riverMessage = (allowance: number) => {
			let sim = starterCity();
			sim.world.data.river = { flow: allowance / 0.3, allowance };
			sim.advanceTo(DAY);
			return sim.diagnostics().messages.find((each) => each.id === "utility.river");
		};
		let pump = starterCity()
			.world.buildings()
			.find((building) => building.type === "waterPump");
		if (pump === undefined) throw new Error("no pump in the starter city");
		expect(rectEdgeNeighbors(pump).some((tile) => isSea(starterCity().world, tile))).toBe(false);

		expect(riverMessage(30)?.params).toMatchObject({ allowance: 30, capacity: 150, served: 1 });
		expect(riverMessage(200)?.params).toMatchObject({ allowance: 200, capacity: 150 });
		expect(riverMessage(300)).toBeUndefined();
	});

	test("the river follows the month's rain", () => {
		let wet = createSmallWorld({}, { trackChanges: false });
		let dry = createSmallWorld({}, { trackChanges: false });
		wet.world.data.weather = { ...wet.world.data.weather, rainfall: 200 };
		dry.world.data.weather = { ...dry.world.data.weather, rainfall: 5 };
		wet.advanceTo(MONTH);
		dry.advanceTo(MONTH);

		expect(wet.world.data.river.flow).toBeGreaterThan(dry.world.data.river.flow);
	});

	test("roads, buildings and water keep rain from soaking in", () => {
		let empty = createSmallWorld({}, { trackChanges: false });
		let city = starterCity();

		expect(openTiles(city.world)).toBeLessThan(openTiles(empty.world));
	});

	test("the soaking count over roads and buildings matches a scan of every tile", () => {
		let sim = starterCity();
		sim.advanceTo(YEAR);
		let world = sim.world;
		let scanned = 0;
		let { width, height } = world.data.config;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				let point = { x, y };
				if (isWater(world, point) || world.layers.transport.get(point) !== 0) continue;
				if (world.buildingAt(point) !== undefined) continue;
				scanned += Math.round(soilClass(world.layers.soil.get(point)).infiltration * 1_000);
			}
		}

		expect(soakingTiles(world)).toBe(scanned / 1_000);
		world.setTile("soil", { x: 1, y: 1 }, SOIL.sand);
		expect(soakingTiles(world)).not.toBe(scanned / 1_000);
	});
});
