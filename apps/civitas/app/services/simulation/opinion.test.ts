/**
 * Public approval: residents judge outcomes against adapting expectations, so approval falls
 * when clinics stop treating everyone and recovers as people get used to it, and each outcome
 * counts against the government holding its power over the city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import { MONTH } from "./calendar";
import { satisfaction, STREETS_SCALE, streetsOutcome, updateOpinion } from "./opinion";

const CITY = "g-ar-caba";

/** A city of adults whose clinics treat `served` of a demand of 100 and meet every other need. */
function closeMonth(sim: Simulation, served: number) {
	let { stats } = sim.world.data;
	let residents = sim.world.data.population[sim.world.municipality];
	if (residents !== undefined) residents.cohorts = [0, 0, 100, 300, 200, 100, 50];
	stats.healthcare.demand = 100;
	stats.healthcare.treated = served;
	updateOpinion(sim.world);
}

describe("satisfaction", () => {
	test("is one half when the outcome meets the expectation and rises with the outcome", () => {
		expect(satisfaction("clinics", 0.9, 0.9)).toBe(0.5);
		expect(satisfaction("clinics", 0.95, 0.9)).toBeGreaterThan(0.5);
		expect(satisfaction("clinics", 0.8, 0.9)).toBeLessThan(0.5);
		expect(satisfaction("income", 1_100, 1_000)).toBeCloseTo(satisfaction("income", 110, 100));
	});
});

describe("approval", () => {
	test("falls when clinics treat half their patients, and recovers as expectations adapt", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		for (let month = 0; month < 3; month++) closeMonth(sim, 100);
		let before = sim.world.data.opinion.governments[CITY]?.approval ?? 0;
		expect(before).toBeCloseTo(0.5);

		closeMonth(sim, 50);
		let after = sim.world.data.opinion.governments[CITY];
		expect(after?.approval).toBeLessThan(before - 0.05);
		expect(after?.components.clinics).toMatchObject({ outcome: 0.5, expectation: 1 });

		for (let month = 0; month < 120; month++) closeMonth(sim, 50);
		expect(sim.world.data.opinion.governments[CITY]?.approval).toBeCloseTo(0.5, 2);
	});

	test("clinics count against whoever holds healthcare over the city", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let city = sim.world.data.governments[CITY];
		let nation = sim.world.data.governments["g-ar"];
		if (city === undefined || nation === undefined) throw new TypeError("missing government");
		city.powers = city.powers.filter((power) => power !== "healthcare");
		nation.powers = [...nation.powers, "healthcare"];

		closeMonth(sim, 100);

		expect(sim.world.data.opinion.governments["g-ar"]?.components.clinics).toBeDefined();
		expect(sim.world.data.opinion.governments[CITY]?.components.clinics).toBeUndefined();
	});

	test("a city without adults records no approval", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		updateOpinion(sim.world);
		expect(sim.world.data.opinion.governments).toEqual({});
	});

	test("reaches the page as one change per judged government", () => {
		let sim = createSmallWorld();
		sim.takeChanges();
		closeMonth(sim, 100);
		expect(sim.takeChanges()).toContainEqual(
			expect.objectContaining({ type: "opinion", government: CITY }),
		);
	});
});

describe("streets", () => {
	/**
	 * A city of `residents` whose first road segment carries `busy` cars at the peak and the rest
	 * one each, with the busy one at `condition` thousandths, every segment owned by the city.
	 */
	function streets(residents: number, condition: number, busy = 100): Simulation {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.world.data.stats.population = residents;
		let segments = Object.values(sim.world.data.roads.segments);
		for (let [index, segment] of segments.entries()) {
			segment.flow = index === 0 ? busy : 1;
			segment.owner = CITY;
			segment.condition = {
				value: index === 0 ? condition : 1_000,
				at: sim.world.data.time,
				rate: 0,
			};
		}
		return sim;
	}

	test("good streets count as fully good, and potholes on the busiest street bring the share down", () => {
		expect(streetsOutcome(streets(50_000, 1_000).world)).toBe(1);
		let worn = streetsOutcome(streets(50_000, 200).world) ?? 1;
		expect(worn).toBeLessThan(0.9);
		let quiet = streetsOutcome(streets(50_000, 200, 1).world) ?? 0;
		expect(Object.keys(streets(0, 0).world.data.roads.segments).length).toBeGreaterThan(1);
		expect(quiet).toBeGreaterThan(worn);
	});

	test("a closed street counts as fully lost while closed", () => {
		let sim = streets(50_000, 1_000);
		let [segment] = Object.values(sim.world.data.roads.segments);
		if (segment === undefined) throw new TypeError("no segment");
		segment.outage = { since: 0, until: sim.world.data.time + MONTH } as typeof segment.outage;
		expect(streetsOutcome(sim.world)).toBeLessThan(0.5);
	});

	test("potholes cost a large city far more approval than a town, and repairs win it back", () => {
		/** The city government's approval after a month of good streets and then one of worn ones. */
		function drop(residents: number): { before: number; after: number; repaired: number } {
			let sim = streets(residents, 1_000);
			closeMonth(sim, 100);
			let before = sim.world.data.opinion.governments[CITY]?.approval ?? 0;
			let [segment] = Object.values(sim.world.data.roads.segments);
			if (segment === undefined) throw new TypeError("no segment");
			segment.condition = { value: 100, at: sim.world.data.time, rate: 0 };
			closeMonth(sim, 100);
			let after = sim.world.data.opinion.governments[CITY]?.approval ?? 0;
			segment.condition = { value: 1_000, at: sim.world.data.time, rate: 0 };
			closeMonth(sim, 100);
			let repaired = sim.world.data.opinion.governments[CITY]?.approval ?? 0;
			return { before, after, repaired };
		}
		let town = drop(2_000);
		let city = drop(5 * STREETS_SCALE);
		expect(before(city) - city.after).toBeGreaterThan(5 * (before(town) - town.after));
		expect(city.repaired).toBeGreaterThan(city.before);

		/** The approval before streets wore. */
		function before(result: { before: number }) {
			return result.before;
		}
	});

	test("a game that ignores the streets judges none", () => {
		let sim = streets(50_000, 100);
		sim.world.data.config.settings = {
			...sim.world.data.config.settings,
			streetsOpinion: "ignored",
		};
		closeMonth(sim, 100);
		expect(sim.world.data.opinion.governments[CITY]?.components.streets).toBeUndefined();
	});

	test("potholes on streets the nation owns count against the nation, whose budget repaves them", () => {
		let sim = streets(5 * STREETS_SCALE, 100);
		let [segment] = Object.values(sim.world.data.roads.segments);
		if (segment === undefined) throw new TypeError("no segment");
		segment.owner = "g-ar";

		closeMonth(sim, 100);

		let nation = sim.world.data.opinion.governments["g-ar"]?.components.streets;
		let city = sim.world.data.opinion.governments[CITY]?.components.streets;
		expect(nation?.outcome).toBeLessThan(0.9);
		expect(city?.outcome).toBe(1);
		expect(sim.world.data.opinion.streets).toMatchObject({ "g-ar": expect.any(Number), [CITY]: 1 });
	});
});
