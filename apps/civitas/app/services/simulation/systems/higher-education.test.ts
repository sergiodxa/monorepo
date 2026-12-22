/**
 * Tests for higher institutes in a town: seats within reach, the academic year's close that
 * admits secondary graduates and qualifies the final year, and the province's grant that runs
 * the institutes of a town of 5,000 or more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Building } from "../types";
import type { World } from "../world";

import { MONTH, YEAR } from "../calendar";
import { AGE_BANDS } from "../demography";
import { population } from "../population";
import { seedQualified } from "../qualifications";
import { PRESETS } from "../settings";

import { higherEducation, INSTITUTE_FUNDED_FROM } from "./higher-education";

/** A town of `residents` with nobody housed, where any staff is allowed unless `staffing`. */
function town(residents: number, staffing: "any" | "qualified" = "any"): World {
	let world = createSmallWorld({ settings: { ...PRESETS.realistic, staffing } }).world;
	let shares = [0.07, 0.13, 0.15, 0.3, 0.23, 0.09, 0.03];
	let cohorts = shares.map((share) => Math.round(share * residents));
	world.data.population[world.municipality] = {
		cohorts,
		qualified: seedQualified(cohorts, AGE_BANDS),
	};
	return world;
}

/** The town moved into the province, which then holds its education. */
function inProvince(world: World): World {
	let territory = world.data.territories[world.municipality];
	if (territory !== undefined) territory.parent = "t-ar-ba";
	let own = world.data.governments[world.data.player.government];
	if (own !== undefined) own.powers = own.powers.filter((power) => power !== "education");
	return world;
}

/** An operating, served institute at `x`, owned by the player's government. */
function institute(world: World, x: number): Building {
	let building: Building = {
		id: world.nextId("b"),
		type: "institute",
		x,
		y: 10,
		width: 5,
		height: 4,
		owner: world.data.governments[world.data.player.government]?.account ?? "",
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 40,
	};
	world.addBuilding(building);
	return building;
}

/** Runs the system's allocate phase at `time`, resolving population requests. */
function allocateAt(world: World, time: number) {
	world.data.time = time;
	higherEducation.phases.allocate?.({
		world,
		request: ((owner: string, request: never) =>
			owner === "population" ? population.resolve(world, request) : 0) as never,
	});
}

describe("higher institutes", () => {
	test("hold no seats and admit nobody in a town without one", () => {
		let world = town(10_000);
		world.data.stats.education.exams.graduates = { secondary: 300 };
		allocateAt(world, YEAR);

		expect(world.data.stats.higherEducation?.seats).toBe(0);
		expect(world.data.higherRoll ?? []).toEqual([]);
	});

	test("admit the year's secondary graduates and qualify those who finish", () => {
		let world = town(10_000);
		institute(world, 20);
		world.data.stats.education.exams.graduates = { secondary: 300, "secondary-biology": 60 };
		allocateAt(world, YEAR);
		let entrants = world.data.stats.higherEducation?.entrants ?? 0;

		expect(world.data.stats.higherEducation?.seats).toBe(900);
		expect(entrants).toBeGreaterThan(50);

		let qualified = world.data.population[world.municipality]?.qualified;
		let teachersBefore = qualified?.teacher?.[2] ?? 0;
		for (let close = 2; close <= 5; close++) allocateAt(world, close * YEAR);

		expect(world.data.stats.higherEducation?.graduates.teacher ?? 0).toBeGreaterThan(0);
		expect(qualified?.teacher?.[2] ?? 0).toBeGreaterThan(teachersBefore);
	});

	test("are paid to run by the province a town of 5,000 or more belongs to", () => {
		let small = inProvince(town(INSTITUTE_FUNDED_FROM - 1_000));
		let large = inProvince(town(INSTITUTE_FUNDED_FROM + 1_000));
		for (let world of [small, large]) {
			institute(world, 20);
			allocateAt(world, MONTH);
			higherEducation.phases.settle?.({ world, request: (() => 0) as never });
		}

		expect(small.data.stats.higherEducation?.funded).toBe(false);
		expect(small.data.stats.higherEducation?.grant).toBeUndefined();
		expect(large.data.stats.higherEducation?.funded).toBe(true);
		expect(large.data.stats.higherEducation?.grant ?? 0).toBeGreaterThan(0);
	});

	test("are the town's own to pay for where it holds a province's powers", () => {
		let world = town(INSTITUTE_FUNDED_FROM + 1_000);
		institute(world, 20);
		allocateAt(world, MONTH);
		higherEducation.phases.settle?.({ world, request: (() => 0) as never });

		expect(world.data.stats.higherEducation?.funded).toBe(true);
		expect(world.data.stats.higherEducation?.grant).toBe(0);
	});

	test("seat only as many students as the teachers schools leave, when the town runs them", () => {
		let world = town(INSTITUTE_FUNDED_FROM - 1_000, "qualified");
		institute(world, 20);
		allocateAt(world, MONTH);

		expect(world.data.stats.higherEducation?.staffed).toBeLessThanOrEqual(1);
		expect(world.data.stats.higherEducation?.seats).toBeLessThanOrEqual(900);
	});
});
