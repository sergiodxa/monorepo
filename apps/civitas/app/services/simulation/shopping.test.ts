/**
 * Tests for where households shop: a town with the shops its residents support keeps their
 * spending, a city short of shops sends part of it to the region, and saves from before buy
 * everything from the city's businesses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { RETAIL_JOBS_PER_RESIDENT } from "./indicators";
import { DAILY_COVERAGE, DAILY_SHARE, localShare, shopCoverage } from "./shopping";
import { economy } from "./systems/economy";
import { DEFAULT_CONFIG } from "./world";

/** A starter town six months in, with its shops staffed. */
function town(shopping: "local-shops" | "anywhere" = "local-shops") {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_CONFIG.settings, shopping } },
		{ trackChanges: false },
	);
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(6 * MONTH);
	return sim;
}

/** The residents at which the town's staffed shops cover `coverage` of what they support. */
function residentsFor(sim: ReturnType<typeof town>, coverage: number): number {
	let staffed =
		shopCoverage(sim.world) * sim.world.data.stats.population * RETAIL_JOBS_PER_RESIDENT;
	return staffed / (coverage * RETAIL_JOBS_PER_RESIDENT);
}

describe("localShare", () => {
	test("a starter town's shops keep all of its residents' spending", () => {
		let sim = town();
		expect(shopCoverage(sim.world)).toBeGreaterThan(0.75);
		expect(localShare(sim.world)).toBe(1);
	});

	test("a quarter of the shops residents support keeps their daily needs, and less keeps less", () => {
		let sim = town();
		let stats = sim.world.data.stats;
		stats.population = residentsFor(sim, DAILY_COVERAGE);
		expect(localShare(sim.world)).toBeCloseTo(DAILY_SHARE, 6);
		stats.population = residentsFor(sim, DAILY_COVERAGE / 2);
		expect(localShare(sim.world)).toBeCloseTo(DAILY_SHARE / 2, 6);
	});

	test("saves from before regional shopping buy everything locally", () => {
		let sim = town("anywhere");
		sim.world.data.stats.population *= 100;
		expect(localShare(sim.world)).toBe(1);
	});
});

describe("regional shopping", () => {
	test("what the city's shops cannot take is spent in the region, outside the city's books", () => {
		let sim = town();
		let world = sim.world;
		let { external, households } = world.data.city;
		world.data.stats.population = residentsFor(sim, DAILY_COVERAGE);
		economy.phases.settle?.({ world, request: (() => 0) as never });

		let ledger = world.data.ledger.previous;
		let away = -(ledger[households]?.["regional-shopping"] ?? 0);
		let local = -(ledger[households]?.consumption ?? 0);
		expect(away).toBeGreaterThan(0);
		expect(ledger[external]?.["regional-shopping"]).toBe(away);
		expect(local / (local + away)).toBeCloseTo(DAILY_SHARE, 2);
	});
});
