/**
 * Tests for the starter layout: its streets join the regional highway, each block carries its
 * zone, its plant lots stay free, and it fits maps of any seed and size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { ROAD, ZONE } from "./catalog";
import { Simulation } from "./engine";
import { buildStarterUtilities, buildWatersidePump, layoutStarterCity } from "./layouts";
import { DEFAULT_SETTINGS } from "./settings";

describe("layoutStarterCity", () => {
	test("joins its streets to the highway and zones one block for each kind", () => {
		let sim = createSmallWorld();

		let result = layoutStarterCity(sim);

		expect(isSuccess(result)).toBe(true);
		if (!isSuccess(result)) return;
		let { origin, blocks } = result.data;
		let main = { x: origin.x + 1, y: origin.y };
		expect(sim.world.layers.transport.get(main)).toBe(ROAD.street);
		expect(sim.world.network().componentOf(main)).toBe(sim.world.regionalComponent());
		for (let block of blocks) {
			let corner = { x: block.area.x, y: block.area.y };
			expect(sim.world.layers.zoning.get(corner)).toBe(ZONE[block.zone]);
		}
	});

	test("lays out on every seed and on the default map, plants included", () => {
		for (let seed of ["a", "b", "river-town", "civitas"]) {
			let sim = createSmallWorld({ seed });
			let layout = layoutStarterCity(sim);
			expect(isSuccess(layout)).toBe(true);
			if (isSuccess(layout)) expect(isSuccess(buildStarterUtilities(sim, layout.data))).toBe(true);
		}
		let large = Simulation.create();
		let layout = layoutStarterCity(large);
		expect(isSuccess(layout)).toBe(true);
		if (isSuccess(layout)) expect(isSuccess(buildStarterUtilities(large, layout.data))).toBe(true);
	});
});

describe("buildWatersidePump", () => {
	/**
	 * A town on the bluff with a street laid on the low ground below it, beside the river and
	 * nearer the water than any of the town's own streets, but joined to none of them.
	 */
	function bluffTownWithStrandedStreet(): Simulation {
		let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
		layoutStarterCity(sim);
		let stranded = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 415, y: 194 },
			to: { x: 426, y: 194 },
		});
		expect(isSuccess(stranded)).toBe(true);
		return sim;
	}

	test("joins a shore pump to the town's water and power, never to a stranded street", () => {
		let sim = bluffTownWithStrandedStreet();
		let { world } = sim;
		let stranded = world.utilityNetwork("water").componentOf({ x: 426, y: 194 });
		expect(stranded).not.toBe(world.regionalUtilityComponent("water"));

		expect(isSuccess(buildWatersidePump(sim))).toBe(true);
		let pump = world.buildings().find((building) => building.type === "waterPump");
		if (pump === undefined) throw new Error("no pump");

		for (let network of ["water", "electricity"] as const) {
			let access = world.utilityNetwork(network).accessOf(pump);
			expect(access).toBe(world.regionalUtilityComponent(network));
		}
	});
});
