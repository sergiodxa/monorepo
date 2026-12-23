/**
 * Tests for qualified wages: a post pays the qualification it uses when a holder fills it, a
 * post nobody qualified fills pays what its worker holds, graduates without posts raise no pay,
 * and a game on flat wages pays every job the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";
import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { GameSettings } from "./settings";

import { MONTH } from "./calendar";
import { toCentavos } from "./money";
import { QUALIFICATIONS } from "./qualifications";
import { DEFAULT_SETTINGS } from "./settings";
import { basicWage, fillingSteps, runningCost, typeWage, WAGE_SCALE, wageRates } from "./wages";

/** A starter city three months in, its jobs staffed, paying wages by `wages`. */
function staffedCity(wages: GameSettings["wages"] = "qualified"): Simulation {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_SETTINGS, wageLevel: "city" } },
		{ trackChanges: false },
	);
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	let { config } = sim.world.data;
	config.settings = { ...config.settings, wages };
	return sim;
}

/** Sets every band's holders of `id` to `count` times what the band can hold, in place. */
function holders(sim: Simulation, id: string, share: number) {
	let residents = sim.world.data.population[sim.world.municipality];
	let counts = residents?.qualified?.[id];
	if (residents === undefined || counts === undefined) return expect.fail(`no ${id} holders`);
	for (let index of counts.keys()) {
		counts[index] = Math.round((residents.cohorts[index] ?? 0) * share);
	}
}

/** Building types with jobs standing in the city and posts that ask for `id`. */
function typesAsking(sim: Simulation, id: string): string[] {
	let types = new Set(
		sim.world
			.buildings()
			.filter((building) => building.workers > 0)
			.map((building) => building.type),
	);
	return [...types].filter((type) => (sim.world.content.buildings[type]?.posts?.[id] ?? 0) > 0);
}

describe("wages", () => {
	test("a game on flat wages pays every job the full wage", () => {
		let sim = staffedCity("flat");
		let rates = wageRates(sim.world);

		expect(basicWage(sim.world)).toBe(sim.world.data.config.prices.wage);
		expect(rates.average).toBe(1);
		expect(rates.posts).toEqual({});
		for (let building of sim.world.buildings()) expect(typeWage(rates, building.type)).toBe(1);
	});

	test("a post filled by a holder pays the qualification it uses, above the basic wage", () => {
		let sim = staffedCity();
		holders(sim, "secondary", 0.9);
		let asking = typesAsking(sim, "secondary");
		expect(asking.length).toBeGreaterThan(0);

		let rates = wageRates(sim.world);
		let secondary = QUALIFICATIONS.secondary?.wageFactor ?? 1;

		expect(basicWage(sim.world)).toBeCloseTo(sim.world.data.config.prices.wage * WAGE_SCALE);
		for (let type of asking) {
			let share = sim.world.content.buildings[type]?.posts?.secondary ?? 0;
			expect(typeWage(rates, type)).toBeGreaterThanOrEqual(1 + share * (secondary - 1) - 1e-9);
		}
		expect(rates.average).toBeGreaterThan(1);
	});

	test("a technician post its holders leave open goes to a technical track, at the track's pay", () => {
		let sim = staffedCity();
		let residents = sim.world.data.population[sim.world.municipality];
		for (let counts of Object.values(residents?.qualified ?? {})) counts.fill(0);
		let asking = typesAsking(sim, "technician");
		expect(asking.length).toBeGreaterThan(0);
		let open = wageRates(sim.world);
		expect(open.posts.technician?.filled).toBe(0);

		holders(sim, "secondary-electrical", 0.5);
		let rates = wageRates(sim.world);
		let electrical = QUALIFICATIONS["secondary-electrical"]?.wageFactor ?? 1;

		expect(rates.posts.technician?.filled).toBe(rates.posts.technician?.asked);
		for (let type of asking) {
			let share = sim.world.content.buildings[type]?.posts?.technician ?? 0;
			expect(typeWage(rates, type)).toBeGreaterThanOrEqual(1 + share * (electrical - 1) - 1e-9);
			expect(typeWage(rates, type)).toBeGreaterThan(typeWage(open, type));
		}
	});

	test("the computing track keeps its own posts before it stands in for a technician", () => {
		let steps = fillingSteps(["technician", "secondary-computing", "secondary"]).map(
			(step) => `${step.required}:${step.holders.join("+")}:${step.substitute}`,
		);
		let own = steps.findIndex((step) => step.startsWith("secondary-computing:"));
		let standIn = steps.indexOf("technician:secondary-computing:true");
		let electrical = steps.indexOf("technician:secondary-electrical:true");
		let secondary = steps.findIndex((step) => step.startsWith("secondary:"));

		expect(own).toBeGreaterThan(
			steps.findIndex((step) => step.startsWith("technician:technician")),
		);
		expect(standIn).toBeGreaterThan(own);
		expect(electrical).toBeLessThan(secondary);
		expect(standIn).toBeLessThan(secondary);
	});

	test("posts nobody qualified fills pay what their workers hold, the basic wage here", () => {
		let sim = staffedCity();
		let residents = sim.world.data.population[sim.world.municipality];
		for (let counts of Object.values(residents?.qualified ?? {})) counts.fill(0);

		let rates = wageRates(sim.world);

		expect(rates.average).toBe(1);
	});

	test("graduates beyond the posts that need them raise no pay and are counted unused", () => {
		let sim = staffedCity();
		holders(sim, "secondary", 0.9);
		let enough = wageRates(sim.world);
		holders(sim, "engineer", 0.3);
		let some = wageRates(sim.world);
		holders(sim, "engineer", 0.6);
		let many = wageRates(sim.world);

		expect(many.average).toBeCloseTo(some.average, 9);
		expect(some.average).toBeGreaterThanOrEqual(enough.average);
		expect(many.unused.engineer ?? 0).toBeGreaterThan(some.unused.engineer ?? 0);
	});
	test("the month's economy report carries the average pay and the unused graduates", () => {
		let sim = staffedCity();
		holders(sim, "technician", 0.6);
		sim.advanceTo(4 * MONTH);

		let wages = sim.diagnostics().economy?.wages;
		expect(wages?.average).toBeGreaterThan(1);
		expect(wages?.unused.technician).toBeGreaterThan(0);
		expect(wages?.basic).toBe(toCentavos(basicWage(sim.world)));
		let technician = wages?.posts.technician;
		expect(technician?.asked).toBeGreaterThan(0);
		expect(technician?.filled).toBe(technician?.asked);
	});
});

describe("scientist posts", () => {
	test("office towers, skyscrapers and factories post for scientists from their secondary posts", () => {
		let buildings = coreContent().buildings;
		let posts = (id: string) => buildings[id]?.posts ?? {};

		expect(posts("officeTower").scientist).toBe(0.02);
		expect(posts("officeSkyscraper").scientist).toBe(0.02);
		expect(posts("factory").scientist).toBe(0.01);
		expect(posts("verticalFactory").scientist).toBe(0.01);
		expect(posts("officeTower").secondary).toBe(0.28);
		expect(posts("factory").secondary).toBe(0.14);
	});
});

describe("runningCost", () => {
	test("prices a school's staff at the city's wages on top of its upkeep, every post filled", () => {
		let sim = staffedCity();
		let rates = wageRates(sim.world);
		let cost = runningCost(sim.world, "school", rates);
		let jobs = sim.world.content.buildings.school?.capabilities.jobs ?? 0;

		expect(cost?.staff).toBe(jobs);
		expect(cost?.wages).toBeCloseTo(jobs * basicWage(sim.world) * typeWage(rates, "school"));
		expect(cost?.wages).toBeGreaterThan(cost?.upkeep ?? 0);
		expect(runningCost(sim.world, "no-such-type")).toBeNull();
	});
});
