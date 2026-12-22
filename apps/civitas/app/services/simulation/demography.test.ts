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
	drawByProfile,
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

describe("drawByProfile", () => {
	test("small groups of arrivals join every age band in proportion over time", () => {
		let random = createRandom("arrivals");
		let totals = MIGRANT_PROFILE.map(() => 0);
		for (let group = 0; group < 500; group++) {
			for (let [band, count] of drawByProfile(2, MIGRANT_PROFILE, random).entries()) {
				totals[band] = (totals[band] ?? 0) + count;
			}
		}
		let weight = MIGRANT_PROFILE.reduce((sum, share) => sum + share, 0);

		expect(totals.reduce((sum, count) => sum + count, 0)).toBe(1_000);
		for (let [band, share] of MIGRANT_PROFILE.entries()) {
			expect(totals[band] ?? 0).toBeCloseTo((1_000 * share) / weight, -2);
		}
	});

	test("large groups split as closely as the largest remainder does", () => {
		let drawn = drawByProfile(1_000, MIGRANT_PROFILE, createRandom("large"));
		let exact = splitByProfile(1_000, MIGRANT_PROFILE);

		for (let [band, count] of drawn.entries())
			expect(Math.abs(count - (exact[band] ?? 0))).toBeLessThanOrEqual(1);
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

	test("one person at a time leaves every band in proportion when drawn", () => {
		let cohorts = [5_000, 5_000, 5_000, 5_000, 5_000, 5_000, 5_000];
		let random = createRandom("leavers");
		let byLargest = [...cohorts];
		for (let person = 0; person < 1_000; person++) {
			removeByProfile(cohorts, 1, EMIGRANT_PROFILE, random);
			removeByProfile(byLargest, 1, EMIGRANT_PROFILE);
		}
		let left = cohorts.map((count) => 5_000 - count);
		let leftByLargest = byLargest.map((count) => 5_000 - count);
		let weight = EMIGRANT_PROFILE.reduce((sum, share) => sum + share, 0);

		expect(leftByLargest.filter((count) => count > 0)).toHaveLength(1);
		for (let [band, share] of EMIGRANT_PROFILE.entries()) {
			expect(left[band] ?? 0).toBeCloseTo((1_000 * share) / weight, -2);
		}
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
