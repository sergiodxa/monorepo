/**
 * Tests for the census and the housing limit it enforces with demographics and migration: the
 * population never outgrows its homes, month after month and right after homes are demolished,
 * and the census counts exactly the residents the cohorts hold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { DAY, MONTH, WEEK, YEAR } from "../calendar";
import { BUILDING_TYPES } from "../catalog";
import { totalPopulation } from "../demography";
import { housingCapacity, population, RETAIL_JOBS_PER_RESIDENT } from "../indicators";

/** The starter city with its plants, run headless. */
function starterCity() {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

describe("housing capacity", () => {
	test("the population never exceeds housing capacity at any month over several years", () => {
		let sim = starterCity();
		let peak = 0;

		for (let month = 1; month <= 5 * 12; month++) {
			sim.advanceTo(month * MONTH);
			expect(population(sim.world)).toBeLessThanOrEqual(housingCapacity(sim.world));
			peak = Math.max(peak, population(sim.world));
		}
		expect(peak).toBeGreaterThan(0);
	});

	test("demolishing homes sends the residents they housed away at once", () => {
		let sim = starterCity();
		sim.advanceTo(YEAR);
		let home = sim.world
			.buildings()
			.filter((building) => (BUILDING_TYPES[building.type]?.capabilities.housing ?? 0) > 0)
			.sort((a, b) => b.residents - a.residents)[0];
		if (home === undefined) throw new Error("The starter city built no homes in a year");
		let before = population(sim.world);
		expect(home.residents).toBeGreaterThan(housingCapacity(sim.world) - before);

		sim.execute({ type: "demolish", actor: sim.player, x: home.x, y: home.y });

		expect(population(sim.world)).toBeLessThanOrEqual(housingCapacity(sim.world));
		expect(population(sim.world)).toBeLessThan(before);
		sim.step();
		expect(sim.world.data.stats.population).toBeLessThanOrEqual(
			sim.world.data.stats.housingCapacity,
		);
	});
});

describe("census", () => {
	test("counts exactly the residents the cohorts hold, all of them housed", () => {
		let sim = starterCity();

		for (let day = 1; day <= 360; day++) {
			sim.advanceTo(day * DAY);
			let time = day * DAY;
			if (time % WEEK === 0 || time % MONTH === 0) continue;
			let cohorts = sim.world.data.population[sim.world.municipality]?.cohorts ?? [];
			let residents = sim.world.buildings().reduce((sum, building) => sum + building.residents, 0);
			expect(sim.world.data.stats.population).toBe(totalPopulation(cohorts));
			expect(residents).toBe(sim.world.data.stats.population);
		}
	});

	test("employment never exceeds the labour force or the jobs", () => {
		let sim = starterCity();

		for (let month = 1; month <= 24; month++) {
			sim.advanceTo(month * MONTH);
			let stats = sim.world.data.stats;
			expect(stats.employed).toBeLessThanOrEqual(Math.min(stats.laborForce, stats.jobs));
			expect(stats.employed + stats.commuters + stats.unemployed).toBe(stats.laborForce);
			expect(stats.commuters).toBeLessThanOrEqual(sim.world.data.config.connections.regionalJobs);
		}
	});

	test("shops in homes open only as far as residents' spending reaches them", () => {
		let sim = starterCity();

		for (let month = 1; month <= 24; month++) {
			sim.advanceTo(month * MONTH);
			let shops = sim.world.buildings().filter((building) => {
				let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
				return (capabilities.housing ?? 0) > 0 && (capabilities.jobs ?? 0) > 0;
			});
			let retail = sim.world
				.buildings()
				.filter((building) => BUILDING_TYPES[building.type]?.category === "commercial")
				.reduce((sum, building) => sum + building.workers, 0);
			let support = Math.floor(sim.world.data.stats.population * RETAIL_JOBS_PER_RESIDENT);
			let shopWorkers = shops.reduce((sum, building) => sum + building.workers, 0);
			expect(shopWorkers).toBeLessThanOrEqual(Math.max(0, support - retail));
		}
	});
});
