/**
 * Public approval: residents judge outcomes against adapting expectations, so approval falls
 * when clinics stop treating everyone and recovers as people get used to it, and each outcome
 * counts against the government holding its power over the city.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import { satisfaction, updateOpinion } from "./opinion";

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
