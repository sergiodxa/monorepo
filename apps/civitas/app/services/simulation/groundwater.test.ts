/**
 * The deep aquifer across the map: its yield drawn the same from the same seed, never barren on
 * land and poorer by the sea, full everywhere in an older save, lowered round crowded wells, and
 * dearer to treat as cesspits and dumps foul it or the sea seeps in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Point } from "./geometry";
import type { Building } from "./types";

import { Simulation } from "./engine";
import {
	coastMetresAt,
	drawdownAt,
	generateGroundwaterMap,
	groundwaterYieldAt,
	localDrawdowns,
	MIN_GROUNDWATER_YIELD,
	nitrateLoads,
	wellQuality,
} from "./groundwater";
import { aquifersFor, BUENOS_AIRES_AQUIFERS, storageAtHead, wellAquifer } from "./hydrology";
import { stepAquifers } from "./systems/hydrology";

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

describe("wells crowding each other", () => {
	/** A new game with operating well fields at `xs` along one row. */
	function fields(xs: number[], groundwater = true) {
		let sim = Simulation.create({ seed: "crowded-wells", groundwater });
		for (let [index, x] of xs.entries()) {
			sim.world.addBuilding({
				id: `field-${index}`,
				type: "wellField",
				x,
				y: 10,
				width: 4,
				height: 4,
				owner: "a-test",
				status: "operating",
				network: null,
				connected: false,
				service: { electricity: 1, water: 1 },
				residents: 0,
				workers: 0,
			});
		}
		return sim;
	}

	test("a neighbour's pumping lowers the water at a well, the more the closer", () => {
		let near = localDrawdowns(fields([10, 20]).world).get("field-0") ?? 0;
		let farther = localDrawdowns(fields([10, 60]).world).get("field-0") ?? 0;
		let apart = localDrawdowns(fields([10, 120]).world).get("field-0") ?? 0;

		expect(near).toBeGreaterThan(farther);
		expect(farther).toBeGreaterThan(0);
		expect(apart).toBe(0);
		expect(localDrawdowns(fields([10]).world).get("field-0")).toBe(0);
	});

	test("lowers nothing in a game whose groundwater is even", () => {
		let sim = fields([10, 20], false);
		expect(localDrawdowns(sim.world).size).toBe(0);
		expect(drawdownAt(sim.world, { x: 15, y: 12 })).toBe(0);
	});

	test("a site beside a pumping field stands lower than one far from it", () => {
		let sim = fields([10]);
		expect(drawdownAt(sim.world, { x: 20, y: 12 })).toBeGreaterThan(
			drawdownAt(sim.world, { x: 100, y: 12 }),
		);
	});
});

describe("the water wells draw", () => {
	/** A new game with one operating well field at `x`, 10, and its deep aquifer. */
	function fieldAt(x: number, groundwater = true) {
		let sim = Simulation.create({ seed: "well-quality", groundwater });
		let field: Building = {
			id: "field",
			type: "wellField",
			x,
			y: 10,
			width: 4,
			height: 4,
			owner: "a-test",
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		};
		sim.world.addBuilding(field);
		let aquifer = wellAquifer(sim.world.data.aquifers);
		if (aquifer === undefined) throw new Error("no aquifer");
		return { sim, field, aquifer };
	}

	test("costs more to treat as nitrate rises past 25 mg/L, and names the larger source", () => {
		let { sim, field, aquifer } = fieldAt(10);
		let at = (mgPerLitre: number) => {
			aquifer.nitrate = (aquifer.storage * mgPerLitre) / 1000;
			return wellQuality(sim.world, field);
		};
		aquifer.nitrateSources = { cesspits: 40, dumps: 10 };

		expect(at(20)).toMatchObject({ treatment: 1, source: null });
		expect(at(50)?.treatment).toBeCloseTo(1.4);
		expect(at(50)?.source).toBe("cesspits");
		expect(at(100)?.treatment).toBeCloseTo(2);
		aquifer.nitrateSources = { cesspits: 1, dumps: 10 };
		expect(at(75)?.source).toBe("dumps");
	});

	test("draws salt at a coastal well once its water falls near sea level", () => {
		let { sim, field, aquifer } = fieldAt(10);
		let map = aquifer.yields;
		if (map === undefined) return expect.fail("no yield grid");
		map.coast = map.coast.map(() => 0);
		expect(wellQuality(sim.world, field)?.salt).toBe(0);
		let tileArea = sim.world.data.config.tileSizeMeters ** 2;
		aquifer.storage = storageAtHead(aquifer, -5, tileArea);
		aquifer.nitrate = (aquifer.storage * 10) / 1000;
		let quality = wellQuality(sim.world, field);
		expect(quality?.salt).toBeCloseTo(1);
		expect(quality?.treatment).toBeCloseTo(3);
		map.coast = map.coast.map(() => 1_000);
		expect(wellQuality(sim.world, field)?.salt).toBeCloseTo(0.5);
	});

	test("cesspits' and dumps' nitrate reaches the water table, and an even game reads none", () => {
		let { sim } = fieldAt(10);
		let none = nitrateLoads(sim.world);
		sim.world.addBuilding({ ...DUMP, id: "dump" });
		sim.world.data.weather = { ...sim.world.data.weather, rainfall: 100 };
		let dumped = nitrateLoads(sim.world);
		expect(dumped.dumps).toBeGreaterThan(none.dumps);
		expect(dumped.dumps).toBeCloseTo(64 * 100 * (0.1 / 30) * 0.3 * 0.1 * 4.43, 6);
		expect(wellQuality(fieldAt(10, false).sim.world, fieldAt(10, false).field)).toBeNull();
	});

	test("a month carries a dump's nitrate into the water table only where groundwater fouls", () => {
		let month = (groundwater: boolean) => {
			let { sim } = fieldAt(10, groundwater);
			sim.world.addBuilding({ ...DUMP, id: "dump" });
			sim.world.data.weather = { ...sim.world.data.weather, rainfall: 100 };
			let [top] = stepAquifers(sim.world, 30);
			return top;
		};
		let fouled = month(true);
		let even = month(false);
		expect(fouled?.nitrate).toBeGreaterThan(even?.nitrate ?? Infinity);
		expect(fouled?.nitrateSources?.dumps).toBeGreaterThan(0);
		expect(even?.nitrateSources).toBeUndefined();
	});
});

/** An open dump at 40, 40, as it stands once open. */
const DUMP: Building = {
	id: "dump",
	type: "openDump",
	x: 40,
	y: 40,
	width: 8,
	height: 8,
	owner: "a-test",
	status: "operating",
	network: null,
	connected: false,
	service: { electricity: 1, water: 1 },
	residents: 0,
	workers: 0,
};
