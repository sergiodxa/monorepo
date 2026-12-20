/**
 * Tests for access: zones tile the map, road distances follow the network, and allocation
 * sends demand to the nearest capacity first, never past capacity or the travel limit, with
 * every unserved person booked under a cause.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Destination, Origin } from "./access";
import type { Point } from "./geometry";

import {
	allocate,
	gridZones,
	roadDistances,
	travelMinutes,
	UNREACHED,
	zoneDistance,
} from "./access";
import { rectsOverlap, tileKey } from "./geometry";

/** A road predicate over a set of tiles. */
function roads(tiles: ReadonlyArray<Point>): (point: Point) => boolean {
	let set = new Set(tiles.map(tileKey));
	return (point) => set.has(tileKey(point));
}

/** The tiles of a horizontal road along row `y`, from `from` to `to` inclusive. */
function row(y: number, from: number, to: number): Point[] {
	return Array.from({ length: to - from + 1 }, (_, index) => ({ x: from + index, y }));
}

describe("gridZones", () => {
	test("tiles the map row by row without overlap, clipping the last row and column", () => {
		let zones = gridZones(20, 10, 8);

		expect(zones.map((zone) => zone.id)).toEqual([
			"z-0-0",
			"z-1-0",
			"z-2-0",
			"z-0-1",
			"z-1-1",
			"z-2-1",
		]);
		expect(zones[2]?.area).toEqual({ x: 16, y: 0, width: 4, height: 8 });
		expect(zones[5]?.area).toEqual({ x: 16, y: 8, width: 4, height: 2 });
		let covered = zones.reduce((sum, zone) => sum + zone.area.width * zone.area.height, 0);
		expect(covered).toBe(200);
		for (let a of zones) {
			for (let b of zones) if (a !== b) expect(rectsOverlap(a.area, b.area)).toBe(false);
		}
	});
});

describe("roadDistances", () => {
	test("counts road steps from the nearest source", () => {
		let distances = roadDistances(10, 3, roads(row(1, 0, 9)), [
			{ x: 0, y: 1 },
			{ x: 9, y: 1 },
		]);

		expect(distances[1 * 10 + 0]).toBe(0);
		expect(distances[1 * 10 + 3]).toBe(3);
		expect(distances[1 * 10 + 6]).toBe(3);
		expect(distances[0]).toBe(UNREACHED);
	});

	test("leaves a disconnected road unreached and ignores sources off the road", () => {
		let isRoad = roads([...row(0, 0, 3), ...row(2, 0, 3)]);
		let distances = roadDistances(4, 3, isRoad, [
			{ x: 0, y: 0 },
			{ x: 0, y: 1 },
		]);

		expect(distances[3]).toBe(3);
		expect(distances[2 * 4 + 0]).toBe(UNREACHED);
		expect(distances[1 * 4 + 0]).toBe(UNREACHED);
	});
});

describe("zoneDistance", () => {
	test("is the nearest reached road tile inside the zone, or null with none", () => {
		let distances = roadDistances(10, 3, roads(row(1, 0, 9)), [{ x: 0, y: 1 }]);

		expect(zoneDistance(distances, 10, { x: 4, y: 0, width: 3, height: 3 })).toBe(4);
		expect(zoneDistance(distances, 10, { x: 4, y: 2, width: 3, height: 1 })).toBeNull();
	});
});

describe("travelMinutes", () => {
	test("converts road steps to minutes at a speed", () => {
		expect(travelMinutes(8, 10, 80)).toBe(1);
		expect(travelMinutes(0, 10, 80)).toBe(0);
	});
});

describe("allocate", () => {
	let near: Record<string, Record<string, number>> = {
		north: { school: 2, college: 9 },
		south: { school: 6, college: 3 },
	};

	/** Travel costs from the `near` table; pairs it leaves out are unreachable. */
	function cost(origin: Origin, destination: Destination): number | null {
		return near[origin.id]?.[destination.id] ?? null;
	}

	test("serves the cheapest pairs first and overflows to the next nearest", () => {
		let result = allocate(
			[
				{ id: "north", demand: 100 },
				{ id: "south", demand: 50 },
			],
			[
				{ id: "school", capacity: 80 },
				{ id: "college", capacity: 60 },
			],
			cost,
			10,
		);

		expect(result.flows).toEqual([
			{ origin: "north", destination: "school", count: 80, cost: 2 },
			{ origin: "south", destination: "college", count: 50, cost: 3 },
			{ origin: "north", destination: "college", count: 10, cost: 9 },
		]);
		expect(result.served).toEqual({ school: 80, college: 60 });
		expect(result.unmet).toEqual({ north: { full: 10 } });
	});

	test("books demand with nothing within the limit as unreachable", () => {
		let result = allocate(
			[{ id: "north", demand: 30 }],
			[{ id: "college", capacity: 100 }],
			cost,
			5,
		);

		expect(result.flows).toEqual([]);
		expect(result.unmet).toEqual({ north: { "no-reachable-provider": 30 } });
	});

	test("books an origin with no destination at all as unreachable", () => {
		let result = allocate([{ id: "east", demand: 7 }], [{ id: "school", capacity: 10 }], cost, 10);
		expect(result.unmet).toEqual({ east: { "no-reachable-provider": 7 } });
	});

	test("breaks equal costs by origin order, then destination order", () => {
		let result = allocate(
			[
				{ id: "a", demand: 5 },
				{ id: "b", demand: 5 },
			],
			[
				{ id: "x", capacity: 3 },
				{ id: "y", capacity: 3 },
			],
			() => 1,
			10,
		);

		expect(result.flows.map((flow) => `${flow.origin}>${flow.destination}:${flow.count}`)).toEqual([
			"a>x:3",
			"a>y:2",
			"b>y:1",
		]);
		expect(result.unmet).toEqual({ b: { full: 4 } });
	});

	test("conserves demand and respects capacity on random networks", () => {
		let random = createRandom("allocation");
		for (let trial = 0; trial < 200; trial++) {
			let origins = Array.from({ length: 6 }, (_, index) => ({
				id: `o${index}`,
				demand: Math.floor(random.next() * 50),
			}));
			let destinations = Array.from({ length: 4 }, (_, index) => ({
				id: `d${index}`,
				capacity: Math.floor(random.next() * 60),
			}));
			let costs = new Map<string, number | null>();
			for (let origin of origins) {
				for (let destination of destinations) {
					let draw = random.next();
					costs.set(`${origin.id}>${destination.id}`, draw < 0.2 ? null : Math.floor(draw * 20));
				}
			}
			let result = allocate(
				origins,
				destinations,
				(origin, destination) => costs.get(`${origin.id}>${destination.id}`) ?? null,
				15,
			);

			for (let origin of origins) {
				let sent = result.flows
					.filter((flow) => flow.origin === origin.id)
					.reduce((sum, flow) => sum + flow.count, 0);
				let unmet = Object.values(result.unmet[origin.id] ?? {}).reduce((a, b) => a + b, 0);
				expect(sent + unmet).toBe(origin.demand);
			}
			for (let destination of destinations) {
				expect(result.served[destination.id] ?? 0).toBeLessThanOrEqual(destination.capacity);
			}
			for (let flow of result.flows) {
				expect(flow.cost).toBeLessThanOrEqual(15);
				expect(flow.count).toBeGreaterThan(0);
			}
		}
	});
});
