/**
 * Tests for heavy vehicles on the roads: waste truck passes routed onto the segments between
 * districts, and the wear they add to the pavement they cross, only where the game counts it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { GameSettings } from "./settings";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { heavyPasses, heavyWear, pavementPasses } from "./heavy-vehicles";
import { toCentavos } from "./money";
import { conditionAt } from "./reliability";
import { directionCapacity, ROAD_DESIGNS } from "./roads";
import { PRESETS } from "./settings";
import { streetLabel } from "./streets";
import { startWaste } from "./waste";
import { districtOf } from "./zones";

/**
 * A long north–south road whose junctions, top to bottom, sit in a depot's district, a district
 * of homes and a landfill's, with one day's waste routes between them kept fixed: waste is off,
 * so no day's collection replaces them.
 */
function wasteCorridor(truckWear: GameSettings["truckWear"] = "on") {
	let sim = createSmallWorld(
		{ width: 64, height: 320, settings: { ...PRESETS.realistic, waste: "off", truckWear } },
		{ trackChanges: false },
	);
	let world = sim.world;
	delete world.data.limits;
	let account = world.data.governments[sim.player]?.account ?? "";
	world.transfer(world.data.city.external, account, toCentavos(5_000_000), "test-grant");
	for (let [from, to] of [
		[4, 120],
		[120, 240],
		[240, 314],
	] as const) {
		sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 20, y: from },
			to: { x: 20, y: to },
		});
	}
	let [depot, homes, site] = [4, 120, 240].map((y) => districtOf(world, { x: 20, y }));
	world.data.waste = startWaste(world.data.time);
	world.data.waste.routes = [
		{
			district: homes ?? 0,
			depotDistrict: depot ?? 0,
			destinationDistrict: site ?? 0,
			tonnes: 360,
		},
	];
	return { sim, world };
}

/** The id of the segment of the road that crosses row `y`. */
function segmentAcross(world: World, y: number): string {
	let segment = Object.values(world.data.roads.segments).find((candidate) => {
		let from = world.data.roads.nodes[candidate.from];
		let to = world.data.roads.nodes[candidate.to];
		return (
			from !== undefined &&
			to !== undefined &&
			Math.min(from.y, to.y) < y &&
			Math.max(from.y, to.y) > y
		);
	});
	return segment?.id ?? "";
}

describe("heavy passes", () => {
	test("route the waste trucks from the depot to the homes, on to the site and back", () => {
		let { world } = wasteCorridor();

		let passes = heavyPasses(world);

		expect(passes.get(segmentAcross(world, 60))).toBe(60);
		expect(passes.get(segmentAcross(world, 180))).toBe(60);
		expect(segmentAcross(world, 280)).not.toBe("");
		expect(passes.has(segmentAcross(world, 280))).toBe(false);
		expect(heavyPasses(world)).toBe(passes);
	});

	test("wear the road they drive faster, and leave it as it was where truck wear is off", () => {
		let worn = wasteCorridor("on");
		let spared = wasteCorridor("off");
		let id = segmentAcross(worn.world, 180);

		worn.sim.advanceTo(2 * MONTH);
		spared.sim.advanceTo(2 * MONTH);

		let condition = (world: World) => {
			let segment = world.data.roads.segments[id];
			return segment?.condition === undefined
				? 1_000
				: conditionAt(segment.condition, world.data.time);
		};
		expect(condition(worn.world)).toBeLessThan(condition(spared.world));
	});

	test("name the street they break, its passes and what its pavement carries", () => {
		let { sim, world } = wasteCorridor();
		let id = segmentAcross(world, 180);
		let segment = world.data.roads.segments[id];
		if (segment !== undefined) segment.condition = { value: 100, at: world.data.time, rate: 0 };

		sim.advanceTo(MONTH);

		expect(world.diagnostics.reliability?.trucks).toEqual({
			segment: id,
			street: streetLabel(segment ?? { street: "" }),
			passes: 60,
			built: pavementPasses("street-2"),
		});
	});
});

describe("heavy wear", () => {
	test("leaves a town's few trucks unfelt and wears a stronger road less", () => {
		let street = directionCapacity(ROAD_DESIGNS["street-2"]!);
		let arterial = directionCapacity(ROAD_DESIGNS["arterial-6"]!);
		let motorway = directionCapacity(ROAD_DESIGNS["motorway-8"]!);

		expect(heavyWear(3, "street-2", street)).toBe(0);
		expect(heavyWear(300, "arterial-6", arterial)).toBeLessThan(
			heavyWear(300, "street-2", street) / 10,
		);
		expect(heavyWear(1_000, "motorway-8", motorway)).toBe(0);
	});
});
