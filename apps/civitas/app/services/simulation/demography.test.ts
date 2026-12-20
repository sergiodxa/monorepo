/**
 * Tests for cohort arithmetic: rounding keeps whole people and the expected mean, splits and
 * removals always account for every person, and years of births, deaths, ageing and migration
 * leave every cohort a non-negative integer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import {
	EMIGRANT_PROFILE,
	MIGRANT_PROFILE,
	laborForce,
	removeByProfile,
	splitByProfile,
	stochasticRound,
	totalPopulation,
} from "./demography";

describe("stochasticRound", () => {
	test("returns whole numbers whose mean is the expected value", () => {
		let random = createRandom("rounding");
		let total = 0;
		for (let draw = 0; draw < 10_000; draw++) {
			let value = stochasticRound(0.3, random);
			expect([0, 1]).toContain(value);
			total += value;
		}

		expect(total / 10_000).toBeCloseTo(0.3, 1);
		expect(stochasticRound(4, random)).toBe(4);
		expect(stochasticRound(-2, random)).toBe(0);
	});
});

describe("splitByProfile", () => {
	test("the parts always add up to the count", () => {
		for (let count of [0, 1, 7, 99, 1_000]) {
			let parts = splitByProfile(count, MIGRANT_PROFILE);
			expect(totalPopulation(parts)).toBe(count);
			for (let part of parts) expect(Number.isInteger(part) && part >= 0).toBe(true);
		}
	});

	test("never gives anyone to a band whose weight is zero", () => {
		let parts = splitByProfile(13, [0, 2, 0, 1]);

		expect(parts[0]).toBe(0);
		expect(parts[2]).toBe(0);
		expect(totalPopulation(parts)).toBe(13);
	});
});

describe("removeByProfile", () => {
	test("falls back to whoever is left when a band runs out", () => {
		let cohorts = [0, 0, 1, 2, 30, 0, 0];

		let removed = removeByProfile(cohorts, 20, EMIGRANT_PROFILE);

		expect(removed).toBe(20);
		expect(totalPopulation(cohorts)).toBe(13);
		for (let count of cohorts) expect(count).toBeGreaterThanOrEqual(0);
	});

	test("removes at most everyone", () => {
		let cohorts = [1, 1, 1, 1, 1, 1, 1];

		expect(removeByProfile(cohorts, 50, EMIGRANT_PROFILE)).toBe(7);
		expect(cohorts).toEqual([0, 0, 0, 0, 0, 0, 0]);
	});
});

describe("laborForce", () => {
	test("counts each band at its participation, rounded down", () => {
		expect(laborForce([10, 10, 10, 10, 10, 10, 10])).toBe(Math.floor(4.5 + 8.2 + 7.2 + 0.8));
	});
});

describe("cohorts over a run", () => {
	test("stay non-negative integers every month for five years", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));

		for (let month = 1; month <= 60; month++) {
			sim.advanceTo(month * MONTH);
			let cohorts = sim.world.data.population[sim.world.municipality]?.cohorts ?? [];
			expect(cohorts).toHaveLength(7);
			for (let count of cohorts) {
				expect(Number.isInteger(count)).toBe(true);
				expect(count).toBeGreaterThanOrEqual(0);
			}
		}
		expect(sim.world.data.population[sim.world.municipality]?.cohorts[0]).toBeGreaterThan(0);
	});
});
