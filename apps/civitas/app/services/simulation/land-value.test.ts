/**
 * Tests for land value: access to jobs sets a base, parks and schools raise it, industry and
 * nuisances lower it by use and fade with distance, the caps keep any mix within bounds, and a
 * source taken away leaves the value exactly as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Point } from "./geometry";

import { DAY, MONTH } from "./calendar";
import { ZONE } from "./catalog";
import { startConstruction } from "./commands";
import { Simulation } from "./engine";
import { firstDifference, randomCommand, runProperty } from "./invariants";
import { CELL_TILES, landValueAt, landValueMap, locationRent } from "./land-value";
import { World } from "./world";

/** A starter city on the property harness's map, with its generator and water pump. */
function found(): Simulation {
	let sim = Simulation.create(
		{ width: 48, height: 32, seed: "land-value-1" },
		{ trackChanges: false },
	);
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

/** A starter city two months in, with jobs to give land a base value. */
function city() {
	let sim = createSmallWorld({}, { trackChanges: false });
	layoutStarterCity(sim);
	sim.advanceTo(2 * MONTH);
	return sim;
}

/** Puts an operating, fully staffed building of `type` at `at`, as if it had stood there for years. */
function stand(sim: ReturnType<typeof city>, type: string, at: Point) {
	let building = sim.world.content.buildings[type]!;
	let placed = startConstruction(
		sim.world,
		building,
		{ ...at, width: building.width, height: building.height },
		sim.player,
		[],
	);
	placed.status = "operating";
	placed.connected = true;
	placed.workers = building.capabilities.jobs ?? 0;
	placed.service = { electricity: 1, water: 1 };
	sim.world.touchBuilding(placed);
	return placed;
}

describe("land value", () => {
	test("access to the city's jobs gives land a base, and an empty map is worth nothing", () => {
		let empty = createSmallWorld({}, { trackChanges: false });
		expect(landValueAt(empty.world, { x: 10, y: 10 }, "homes").value).toBe(0);

		let sim = city();
		let map = landValueMap(sim.world, "homes");
		expect(Math.max(...map.values)).toBeGreaterThan(0);
	});

	test("a park raises homes nearby more than far away, and names itself", () => {
		let sim = city();
		let near = { x: 2, y: 2 };
		let far = { x: 44, y: 30 };
		let before = landValueAt(sim.world, near, "homes");
		let park = stand(sim, "park", { x: 0, y: 0 });

		let after = landValueAt(sim.world, near, "homes");
		let distant = landValueAt(sim.world, far, "homes");

		expect(after.raise).toBeGreaterThan(before.raise);
		expect(after.effects.some((each) => each.kind === "park" && each.source === park.id)).toBe(
			true,
		);
		expect(distant.effects.some((each) => each.source === park.id)).toBe(false);
	});

	test("rents keep this minute's prices, and the map shows a new park at once", () => {
		let sim = city();
		let lot = { x: 2, y: 2, width: 2, height: 2 };
		let before = locationRent(sim.world, lot, ZONE.residential);
		let shown = landValueAt(sim.world, lot, "homes").raise;
		stand(sim, "park", { x: 0, y: 0 });

		expect(locationRent(sim.world, lot, ZONE.residential)).toBe(before);
		expect(landValueAt(sim.world, lot, "homes").raise).toBeGreaterThan(shown);
		sim.world.data.time += 1;
		expect(locationRent(sim.world, lot, ZONE.residential)).toBeGreaterThan(before);
	});

	test("a factory's noise and air lower homes far more than industry, and a park beside it does not undo it", () => {
		let sim = city();
		let at = { x: 4, y: 4 };
		let clean = landValueAt(sim.world, at, "homes");
		stand(sim, "factory", { x: 0, y: 0 });

		let homes = landValueAt(sim.world, at, "homes");
		let industry = landValueAt(sim.world, at, "industry");
		expect(homes.lower).toBeGreaterThan(clean.lower);
		expect(homes.lower).toBeGreaterThan(industry.lower);
		expect(
			homes.effects.some(
				(each) => (each.kind === "noise" || each.kind === "air") && each.source === "industry",
			),
		).toBe(true);

		stand(sim, "park", { x: 6, y: 6 });
		let mixed = landValueAt(sim.world, at, "homes");
		expect(mixed.lower).toBeGreaterThan(clean.lower);
		expect(mixed.value).toBeGreaterThan(0);
		expect(mixed.lower).toBeLessThanOrEqual(0.7);
		expect(mixed.raise).toBeLessThanOrEqual(1);
	});

	test("taking a source away leaves the value exactly as it was", () => {
		let sim = city();
		let at = { x: 3, y: 3 };
		let before = landValueAt(sim.world, at, "homes");
		let factory = stand(sim, "factory", { x: 0, y: 0 });
		expect(landValueAt(sim.world, at, "homes").lower).toBeGreaterThan(before.lower);

		sim.world.removeBuilding(factory.id);
		let after = landValueAt(sim.world, at, "homes");

		expect(after.lower).toBeCloseTo(before.lower, 12);
		expect(after.raise).toBeCloseTo(before.raise, 12);
	});

	test("a thousand builds and demolitions leave every cell as a freshly loaded city prices it", () => {
		let sim = city();
		let standing: string[] = [];
		let seed = 7;
		let next = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let step = 0; step < 1_000; step++) {
			if (standing.length > 0 && next() < 0.45) {
				let [id] = standing.splice(Math.floor(next() * standing.length), 1);
				sim.world.removeBuilding(id!);
			} else {
				let type = next() < 0.5 ? "park" : "school";
				let at = { x: Math.floor(next() * 120), y: Math.floor(next() * 90) };
				standing.push(stand(sim, type, at).id);
			}
			landValueMap(sim.world, "homes");
		}
		let fresh = World.fromJSON(sim.snapshot());

		let raises = (world: World) =>
			Array.from({ length: 30 * 22 }, (_, index) => {
				let at = { x: (index % 30) * 4, y: Math.floor(index / 30) * 4 };
				return landValueAt(world, at, "homes").raise;
			});
		expect(raises(sim.world)).toEqual(raises(fresh));
	});

	test("a year of random commands keeps every cell's effects, in order, as a freshly loaded city lists them", () => {
		let watch = () => {
			let checked = -1;
			return (world: World) => {
				if (world.data.time % DAY !== 0 || world.data.time === checked) return [];
				checked = world.data.time;
				let fresh = World.fromJSON(world.toJSON());
				let prices = (each: World) =>
					Array.from({ length: Math.ceil(each.data.config.height / CELL_TILES) }, (_, row) =>
						Array.from({ length: Math.ceil(each.data.config.width / CELL_TILES) }, (_, column) =>
							(["homes", "commerce", "industry"] as const).map((use) => {
								let { base, raise, lower, effects } = landValueAt(
									each,
									{ x: column * CELL_TILES, y: row * CELL_TILES },
									use,
								);
								let listed = effects.map(
									(effect) => `${effect.kind}|${effect.source}|${effect.amount}`,
								);
								return { base, raise, lower, effects: listed };
							}),
						),
					);
				let difference = firstDifference(prices(world), prices(fresh));
				return difference === null ? [] : [difference];
			};
		};

		for (let seed of ["land-value-1", "land-value-2"]) {
			let report = runProperty({
				seed,
				months: 12,
				invariants: [{ name: "land-value-matches-fresh", watch }],
			});

			expect(report.violations).toEqual([]);
		}
	}, 40_000);

	test("a city loaded on any day plays on as the running one: buildings, land values and money", () => {
		let running = found();
		let random = createRandom("loaded-plays-on");
		let playUntil = (end: number, sims: Simulation[]) => {
			while ((sims[0]?.world.data.time ?? end) < end) {
				let command = randomCommand(running.world, random);
				for (let each of sims) each.execute(command);
				let next = Math.min(end, running.world.data.time + random.int(1, 240) * 60);
				for (let each of sims) each.advanceTo(next);
			}
		};
		playUntil(21 * DAY, [running]);
		let loaded = Simulation.restore(running.snapshot(), { trackChanges: false });
		playUntil(21 * DAY + 3 * MONTH, [running, loaded]);

		let values = (each: World) =>
			Array.from({ length: 12 * 8 }, (_, index) => {
				let at = { x: (index % 12) * CELL_TILES, y: Math.floor(index / 12) * CELL_TILES };
				return landValueAt(each, at, "homes").value;
			});
		expect(firstDifference(running.snapshot(), loaded.snapshot())).toBeNull();
		expect(values(loaded.world)).toEqual(values(running.world));
	});

	test("streets whose traffic and pavement keep moving price every cell as a freshly loaded city", () => {
		let sim = city();
		let standing: string[] = [];
		let seed = 11;
		let next = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		let effects = (world: World) =>
			Array.from({ length: 30 * 22 }, (_, index) => {
				let {
					raise,
					lower,
					effects: listed,
				} = landValueAt(world, { x: (index % 30) * 4, y: Math.floor(index / 30) * 4 }, "homes");
				return {
					raise,
					lower,
					effects: listed.map((each) => `${each.kind}|${each.source}|${each.amount}`),
				};
			});
		let segments = Object.values(sim.world.data.roads.segments);
		let differences: string[] = [];
		for (let step = 0; step < 400; step++) {
			let segment = segments[Math.floor(next() * segments.length)]!;
			let roll = next();
			if (roll < 0.4) segment.flow = Math.floor(next() * 1_200);
			else if (roll < 0.7) {
				segment.condition = { value: Math.floor(next() * 1_000), at: sim.world.data.time, rate: 0 };
			} else if (standing.length > 0 && roll < 0.85) {
				let [id] = standing.splice(Math.floor(next() * standing.length), 1);
				sim.world.removeBuilding(id!);
			} else {
				let at = { x: Math.floor(next() * 120), y: Math.floor(next() * 90) };
				standing.push(stand(sim, next() < 0.5 ? "park" : "school", at).id);
			}
			sim.world.data.time += 1;
			landValueMap(sim.world, "homes");
			if (step % 25 !== 24) continue;
			let difference = firstDifference(effects(sim.world), effects(World.fromJSON(sim.snapshot())));
			if (difference !== null) differences.push(`step ${step}: ${difference}`);
		}

		expect(differences).toEqual([]);
	});
});
