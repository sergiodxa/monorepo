/**
 * Tests for schools and clinics as systems: seats and care follow the qualified staff the city
 * has, a game without the staffing rule serves at full capacity, enrolment never exceeds seats,
 * and schools graduate pupils who then hold primary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { PopulationRequest } from "../population";
import type { SystemContext } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { AGE_BANDS } from "../demography";
import { population } from "../population";
import { emptyQualified, seedQualified } from "../qualifications";
import { PRESETS } from "../settings";

import { education, schooling } from "./education";
import { clinicCare, healthcare } from "./healthcare";

/** An operating, connected, fully served building of `type` at `x`. */
function serviceBuilding(world: World, type: string, x: number): Building {
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y: 0,
		width: 1,
		height: 1,
		owner: world.data.player.government,
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
	};
	world.addBuilding(building);
	return building;
}

/** A city of 10,000 with a school and a clinic, whose residents hold `qualified`. */
function cityWithServices(staffed: boolean, staffing: "qualified" | "any" = "qualified") {
	let simulation = createSmallWorld({ settings: { ...PRESETS.realistic, staffing } });
	let world = simulation.world;
	let cohorts = [700, 1300, 1500, 3000, 2300, 900, 300];
	world.data.population[world.municipality] = {
		cohorts,
		qualified: staffed ? seedQualified(cohorts, AGE_BANDS) : emptyQualified(cohorts.length),
	};
	serviceBuilding(world, "school", 0);
	serviceBuilding(world, "clinic", 2);
	return world;
}

describe("staffing", () => {
	test("a school and a clinic with qualified staff serve at full capacity", () => {
		let world = cityWithServices(true);

		expect(schooling(world)).toMatchObject({ seats: 300, staffed: 1 });
		expect(clinicCare(world)).toMatchObject({ capacity: 600, staffed: 1 });
	});

	test("without teachers or clinical staff they serve nobody", () => {
		let world = cityWithServices(false);

		expect(schooling(world).seats).toBe(0);
		expect(clinicCare(world).capacity).toBe(0);
	});

	test("a game that staffs with anyone serves at full capacity", () => {
		let world = cityWithServices(false, "any");

		expect(schooling(world).seats).toBe(300);
		expect(clinicCare(world).capacity).toBe(600);
	});
});

describe("education", () => {
	test("enrols no more pupils than it has seats, and graduates primary each month", () => {
		let world = cityWithServices(true);
		let before = world.data.population[world.municipality]?.qualified.primary?.[1] ?? 0;
		world.data.time = MONTH;
		let context = contextFor(world);

		education.phases.allocate?.(context);

		let stats = world.data.stats.education;
		expect(stats.enrolled).toBe(300);
		expect(stats.enrolled).toBeLessThanOrEqual(stats.capacity);
		let after = world.data.population[world.municipality]?.qualified.primary?.[1] ?? 0;
		expect(after).toBeGreaterThan(before);
	});
});

describe("healthcare", () => {
	test("untreated urgent care adds deaths on the first day of a month", () => {
		let world = cityWithServices(false);
		let context = contextFor(world);
		healthcare.phases.allocate?.(context);
		let deaths = 0;
		for (let month = 1; month <= 12; month++) {
			world.data.time = month * MONTH;
			healthcare.phases.declare?.(context);
			deaths += world.data.populationFlows.current.deaths ?? 0;
			world.data.populationFlows.current = {};
		}

		expect(world.data.stats.healthcare.treated).toBe(0);
		expect(deaths).toBeGreaterThan(0);
	});
});

/** A phase handler's context whose requests reach the population owner, as inside a tick. */
function contextFor(world: World): SystemContext {
	let request = (_owner: "population", asked: PopulationRequest) =>
		population.resolve(world, asked);
	return { world, request: request as unknown as SystemContext["request"] };
}
