/**
 * Tests for districts and the travel skims between them: one district per chunk entered at the
 * node nearest its centre, road km and free-flow minutes along the fastest route, and districts
 * no road joins left at Infinity, and when a city turns to measuring them a few districts an hour.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test, vi } from "vitest";

import { ROAD } from "./catalog";
import { World } from "./world";
import {
	districtOf,
	districts,
	freeFlowSkims,
	rollingTravel,
	TRAVEL_WORK,
	travelSkims,
} from "./zones";

/** The default world with its highway continued east as a street to x = 90. */
function extendedWorld(): World {
	let world = World.create();
	let row = Math.floor(world.data.config.height / 2);
	let tiles = Array.from({ length: 60 }, (_, index) => ({ x: 31 + index, y: row }));
	world.setRoads(tiles, ROAD.street);
	return world;
}

describe("districts", () => {
	test("divides the default map into 4 by 3 chunks, row by row", () => {
		let world = World.create();
		expect(districts(world)).toHaveLength(12);
		expect(districtOf(world, { x: 40, y: 70 })).toBe(9);
	});
});

describe("travelSkims", () => {
	test("measures road km along the route and is symmetric on two-way roads", () => {
		let world = extendedWorld();
		let skims = travelSkims(world);
		let west = districtOf(world, { x: 10, y: 48 });
		let east = districtOf(world, { x: 80, y: 48 });
		let [from, to] = [skims.districts[west]?.node ?? "", skims.districts[east]?.node ?? ""];
		let a = world.data.roads.nodes[from];
		let b = world.data.roads.nodes[to];

		expect(skims.km[west]?.[east]).toBeCloseTo(Math.abs((a?.x ?? 0) - (b?.x ?? 0)) / 100);
		expect(skims.km[east]?.[west]).toBe(skims.km[west]?.[east]);
		expect(skims.km[west]?.[west]).toBe(0);
		expect(skims.minutes[west]?.[east]).toBeGreaterThan(0);
	});

	test("leaves a district with no road joining it at Infinity", () => {
		let world = extendedWorld();
		world.setRoads(
			[
				{ x: 110, y: 10 },
				{ x: 111, y: 10 },
			],
			ROAD.street,
		);
		let skims = travelSkims(world);
		let island = districtOf(world, { x: 110, y: 10 });
		let west = districtOf(world, { x: 10, y: 48 });
		let empty = districtOf(world, { x: 10, y: 10 });

		expect(skims.km[west]?.[island]).toBe(Infinity);
		expect(skims.minutes[island]?.[west]).toBe(Infinity);
		expect(skims.districts[empty]?.node).toBeNull();
	});

	test("a faster road takes fewer minutes per km, measured afresh after the change", () => {
		let world = extendedWorld();
		let west = districtOf(world, { x: 10, y: 48 });
		let east = districtOf(world, { x: 80, y: 48 });
		let before = travelSkims(world);
		expect(travelSkims(world)).toBe(before);

		let row = Math.floor(world.data.config.height / 2);
		let tiles = Array.from({ length: 58 }, (_, index) => ({ x: 32 + index, y: row }));
		world.setRoads(tiles, ROAD.avenue);
		let after = travelSkims(world);

		expect(after).not.toBe(before);
		let pace = (skims: typeof before) =>
			(skims.minutes[west]?.[east] ?? 0) / (skims.km[west]?.[east] ?? 1);
		expect(pace(after)).toBeLessThan(pace(before));
	});
});

describe("congested travel", () => {
	test("a segment's peak flow slows the minutes through it but leaves the km", () => {
		let world = extendedWorld();
		let west = districtOf(world, { x: 10, y: 48 });
		let east = districtOf(world, { x: 80, y: 48 });
		let free = freeFlowSkims(world);
		expect(travelSkims(world).minutes[west]?.[east]).toBe(free.minutes[west]?.[east]);

		for (let segment of Object.values(world.data.roads.segments)) segment.flow = 1_600;
		let congested = travelSkims(world);

		expect(congested.km[west]?.[east]).toBe(free.km[west]?.[east]);
		expect(congested.minutes[west]?.[east]).toBeGreaterThan(free.minutes[west]?.[east] ?? 0);
		expect(freeFlowSkims(world)).toBe(free);
	});
});

describe("rollingTravel", () => {
	let whole = TRAVEL_WORK.whole;
	afterEach(() => {
		TRAVEL_WORK.whole = whole;
		vi.restoreAllMocks();
	});

	test("counts the roads once per network, and again once they change", () => {
		let world = World.create();
		let nodes = Object.keys(world.data.roads.nodes).length;
		let chunks = districts(world).length;
		TRAVEL_WORK.whole = chunks * nodes;
		world.network();
		let keys = vi.spyOn(Object, "keys");

		for (let call = 0; call < 50; call++) expect(rollingTravel(world)).toBe(false);
		let counted = keys.mock.calls.filter(([value]) => value === world.data.roads.nodes).length;
		expect(counted).toBe(1);
		let row = Math.floor(world.data.config.height / 2);
		world.setRoads(
			[
				{ x: 40, y: row - 6 },
				{ x: 40, y: row - 5 },
				{ x: 40, y: row - 4 },
			],
			ROAD.street,
		);
		world.setRoads(
			[
				{ x: 60, y: row + 4 },
				{ x: 60, y: row + 5 },
			],
			ROAD.street,
		);

		expect(Object.keys(world.data.roads.nodes).length).toBeGreaterThan(nodes);
		expect(rollingTravel(world)).toBe(true);
	});
});
