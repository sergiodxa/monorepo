/**
 * Tests for growth that feeds itself: the yearly rate cap by pace and size, the export market's
 * monthly step towards its ceiling, and the connections a fixed pace leaves as configured.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { connectionsOf, nextExportJobs, yearlyGrowthCap } from "./growth";
import { DEFAULT_SETTINGS } from "./settings";

describe("yearlyGrowthCap", () => {
	test("a city at normal pace may grow about 30% a year until tens of thousands, a million 12%", () => {
		expect(yearlyGrowthCap("normal", 1_000)).toBeCloseTo(0.3, 3);
		expect(yearlyGrowthCap("normal", 20_000)).toBeCloseTo(0.282, 3);
		expect(yearlyGrowthCap("normal", 100_000)).toBeCloseTo(0.1676, 3);
		expect(yearlyGrowthCap("normal", 1_000_000)).toBeCloseTo(0.1206, 3);
	});

	test("the cap eases as the city grows", () => {
		let caps = [1_000, 10_000, 100_000, 1_000_000].map((size) => yearlyGrowthCap("normal", size));
		for (let index = 1; index < caps.length; index++) {
			expect(caps[index]).toBeLessThan(caps[index - 1] ?? Infinity);
		}
	});

	test("slow takes two thirds of normal, fast one and a half times, fixed none", () => {
		let normal = yearlyGrowthCap("normal", 5_000);
		expect(yearlyGrowthCap("slow", 5_000)).toBeCloseTo((normal * 2) / 3, 10);
		expect(yearlyGrowthCap("fast", 5_000)).toBeCloseTo(normal * 1.5, 10);
		expect(yearlyGrowthCap("fixed", 5_000)).toBe(0);
	});
});

describe("nextExportJobs", () => {
	test("a fixed pace keeps the configured market", () => {
		expect(nextExportJobs(900, { pace: "fixed", residents: 10_000, base: 400 })).toBe(400);
	});

	test("the market rises by at most a twelfth of the yearly cap towards its ceiling", () => {
		let next = nextExportJobs(1_000, { pace: "normal", residents: 10_000, base: 400 });
		let cap = yearlyGrowthCap("normal", 10_000);
		expect(next).toBeCloseTo(1_000 * (1 + cap / 12), 10);
	});

	test("the market stops at its ceiling, half a job per resident", () => {
		expect(nextExportJobs(2_490, { pace: "fast", residents: 5_000, base: 400 })).toBe(2_500);
	});

	test("a shrinking city loses its market gradually, never below the base", () => {
		let next = nextExportJobs(5_000, { pace: "normal", residents: 2_000, base: 400 });
		expect(next).toBeLessThan(5_000);
		expect(next).toBeGreaterThan(4_800);
		expect(nextExportJobs(410, { pace: "normal", residents: 0, base: 400 })).toBe(400);
	});
});

describe("connectionsOf", () => {
	test("a fixed pace reads the configured connections at any size", () => {
		let sim = createSmallWorld();
		sim.world.data.stats.population = 50_000;

		expect(connectionsOf(sim.world)).toEqual({
			regionalJobs: 120,
			regionalLabor: 40,
			industrialMarket: 400,
		});
	});

	test("a growing pace scales the region with the city and reads the saved market", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, growthPace: "normal" } });
		sim.world.data.stats.population = 50_000;
		sim.world.data.exportMarket = { jobs: 9_000 };

		expect(connectionsOf(sim.world)).toEqual({
			regionalJobs: 2_500,
			regionalLabor: 5_000,
			industrialMarket: 9_000,
		});
	});
});

describe("the monthly economy", () => {
	test("moves a growing pace's market towards what the city supports", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, growthPace: "normal" } });
		sim.world.data.exportMarket = { jobs: 1_000 };

		sim.advanceTo(MONTH);

		let jobs = sim.world.data.exportMarket.jobs;
		expect(jobs).toBeLessThan(1_000);
		expect(jobs).toBeGreaterThan(900);
	});

	test("keeps a fixed pace's market at its configured size", () => {
		let sim = createSmallWorld();

		sim.advanceTo(MONTH);

		expect(sim.world.data.exportMarket).toEqual({ jobs: 400 });
	});
});
