/**
 * Tests for water rationing: a shortage closes workplaces' jobs over months rather than at once,
 * the thirstiest workplaces per job close first, and jobs come back within a month of the water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Building } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { effectiveJobs } from "./indicators";
import { capabilitiesOf } from "./technology";
import { rationable, rationingTargets, rationWater } from "./water-rationing";

/** The starter city a few months in, with its workplaces operating. */
function startedCity() {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	return sim;
}

/** Operating workplaces that draw water, thirstiest per job first. */
function workplaces(world: World): Building[] {
	let intensity = (building: Building) => {
		let capabilities = capabilitiesOf(building, world.content);
		return (capabilities.waterDemand ?? 0) / (capabilities.jobs ?? 1);
	};
	return world
		.buildings()
		.filter((building) => building.service.water > 0 && rationable(building, world.content))
		.sort((a, b) => intensity(b) - intensity(a) || a.id.localeCompare(b.id));
}

/** Every workplace's jobs open today. */
function openJobs(world: World): number {
	return world.buildings().reduce((sum, b) => sum + effectiveJobs(b, world.content), 0);
}

/** Sets every building's water service to `share`, as a uniform shortage would. */
function shortOfWater(world: World, share: number) {
	for (let building of world.buildings()) building.service.water = share;
}

/** Runs `days` days of rationing on the current service. */
function ration(world: World, days: number) {
	for (let day = 0; day < days; day++) rationWater(world);
}

describe("water rationing", () => {
	test("a shortage closes jobs a little each day, not all at once", () => {
		let sim = startedCity();
		let world = sim.world;
		expect(workplaces(world).length).toBeGreaterThan(0);
		let before = openJobs(world);

		shortOfWater(world, 0.5);
		ration(world, 1);
		expect(openJobs(world)).toBeGreaterThanOrEqual(before - workplaces(world).length);

		ration(world, 59);
		let twoMonths = openJobs(world);
		expect(twoMonths).toBeLessThan(before);
		expect(twoMonths).toBeGreaterThan(before * 0.5);
	});

	test("the thirstiest workplaces per job close first and the lightest keep their jobs", () => {
		let world = startedCity().world;
		let places = workplaces(world);
		let lightest = places.at(-1)!;
		let thirstiest = places[0]!;
		expect(places.length).toBeGreaterThan(1);
		let demand = (b: Building) => capabilitiesOf(b, world.content).waterDemand ?? 0;
		let short = demand(thirstiest) / places.reduce((sum, b) => sum + demand(b), 0);

		shortOfWater(world, 1 - short / 2);
		let targets = rationingTargets(world);

		expect(targets.get(thirstiest.id)).toBeCloseTo(0.5, 6);
		expect(targets.get(lightest.id)).toBe(0);
		ration(world, 200);
		expect(thirstiest.rationed).toBeCloseTo(0.5, 6);
		expect(lightest.rationed).toBeUndefined();
	});

	test("jobs reopen within a month once the water returns", () => {
		let world = startedCity().world;
		let before = openJobs(world);
		shortOfWater(world, 0.3);
		ration(world, 120);
		expect(openJobs(world)).toBeLessThan(before);

		shortOfWater(world, 1);
		ration(world, 30);

		expect(openJobs(world)).toBe(before);
		expect(world.buildings().every((building) => building.rationed === undefined)).toBe(true);
	});

	test("a workplace off every water line works at the service it gets", () => {
		let world = startedCity().world;
		let place = workplaces(world)[0]!;
		place.service.water = 0;

		rationWater(world);

		expect(rationable(place, world.content)).toBe(false);
		expect(effectiveJobs(place, world.content)).toBe(0);
	});
});
