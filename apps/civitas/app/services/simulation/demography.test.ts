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
import { monthlyNeedByKind } from "./care-kinds";
import {
	AGE_BANDS,
	ageBandsFor,
	drawByProfile,
	EMIGRANT_PROFILE,
	MIGRANT_PROFILE,
	laborForce,
	monthOfLife,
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

/** A grown city's age mix: the young one twenty years of arrivals leave, as 100,000 people. */
const GROWN_CITY: ReadonlyArray<number> = [0.102, 0.156, 0.159, 0.375, 0.152, 0.047, 0.009].map(
	(share) => Math.round(share * 100_000),
);

/** Share of a stopped city's residents who leave each year, each replaced by an arrival. */
const TURNOVER = 0.04;

/**
 * Fifty years of a city that stopped growing, at today's fertility: deaths and births as each
 * month draws them, and arrivals refilling the homes deaths and departures leave. Returns the
 * cohorts at the start of every tenth year.
 */
function stoppedCity(): number[][] {
	let bands = ageBandsFor("today");
	let random = createRandom("stopped-city");
	let cohorts = [...GROWN_CITY];
	let size = totalPopulation(cohorts);
	let decades: number[][] = [];
	for (let year = 0; year <= 50; year++) {
		if (year % 10 === 0) decades.push([...cohorts]);
		for (let month = 0; month < 12; month++) {
			let { deaths, ageing, births } = monthOfLife(cohorts, random, bands);
			let change = (band: number, by: number) => {
				cohorts[band] = (cohorts[band] ?? 0) + by;
			};
			for (let band = 0; band < cohorts.length; band++) change(band, -(deaths[band] ?? 0));
			for (let band = cohorts.length - 2; band >= 0; band--) {
				change(band, -(ageing[band] ?? 0));
				change(band + 1, ageing[band] ?? 0);
			}
			change(0, births);
			removeByProfile(cohorts, Math.round((size * TURNOVER) / 12), EMIGRANT_PROFILE, random);
			let gap = size - totalPopulation(cohorts);
			for (let [band, count] of splitByProfile(Math.max(0, gap), MIGRANT_PROFILE).entries()) {
				change(band, count);
			}
		}
	}
	return decades;
}

/** Care units a month per resident, all kinds together. */
function carePerResident(cohorts: ReadonlyArray<number>): number {
	let need = monthlyNeedByKind(cohorts, ageBandsFor("today")).need;
	let total = Object.values(need).reduce((sum, units) => sum + units, 0);
	return total / totalPopulation(cohorts);
}

describe("fertility", () => {
	test("today's rates give about 1.5 children per woman, the high ones about 2.9", () => {
		let childrenPerWoman = (fertility: "today" | "high") =>
			ageBandsFor(fertility).reduce(
				(sum, band) =>
					sum + 2 * band.fertility * (Number.isFinite(band.to) ? band.to - band.from : 0),
				0,
			);

		expect(childrenPerWoman("today")).toBeCloseTo(1.48, 2);
		expect(childrenPerWoman("high")).toBeCloseTo(2.9, 2);
		expect(ageBandsFor("high")).toBe(AGE_BANDS);
	});

	test("a city that stops growing ages gradually over fifty years and keeps its workers", () => {
		let decades = stoppedCity();
		let workers = decades.map((cohorts) => laborForce(cohorts) / totalPopulation(cohorts));
		let care = decades.map((cohorts) => carePerResident(cohorts));
		let elderly = decades.map(
			(cohorts) => ((cohorts[5] ?? 0) + (cohorts[6] ?? 0)) / totalPopulation(cohorts),
		);

		expect(Math.min(...workers)).toBeGreaterThan(0.44);
		expect((care.at(-1) ?? 0) / (care[0] ?? 1)).toBeLessThan(1.5);
		for (let decade = 1; decade < care.length; decade++) {
			expect((care[decade] ?? 0) / (care[decade - 1] ?? 1)).toBeLessThan(1.15);
		}
		expect(elderly.at(-1) ?? 0).toBeGreaterThan(0.15);
		expect(elderly.at(-1) ?? 0).toBeLessThan(0.25);
	});
});
