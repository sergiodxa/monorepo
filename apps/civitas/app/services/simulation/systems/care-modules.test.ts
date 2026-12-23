/**
 * Tests for care by kind: hospital modules that need others beside them, staff and supplies
 * that follow the care given, free public care and its charges, health posts grown into health
 * centres, and what a town's care costs it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { PopulationRequest } from "../population";
import type { ProviderRequest } from "../providers";
import type { SystemContext } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { MIN_STAFFING_SHARE, staffingShare } from "../care-kinds";
import { executeCommand } from "../commands";
import { AGE_BANDS } from "../demography";
import { population } from "../population";
import { providers } from "../providers";
import { seedQualified } from "../qualifications";
import { PRESETS } from "../settings";
import { startWaste } from "../waste";

import {
	clinicCare,
	exposureWorkdaysLost,
	healthcare,
	WORKDAYS_LOST_UNTREATED,
	workdaysLost,
} from "./healthcare";

/** An operating, connected, fully served building of `type` with its top-left at `x`. */
function healthBuilding(world: World, type: string, x: number): Building {
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y: 0,
		width: 1,
		height: 1,
		owner: world.data.governments[world.data.player.government]?.account ?? "",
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

/** A town of `residents` people with no health building yet, staffed by anyone. */
function town(residents: number): World {
	let world = createSmallWorld({ settings: { ...PRESETS.realistic, staffing: "any" } }).world;
	let shares = [0.07, 0.13, 0.15, 0.3, 0.23, 0.09, 0.03];
	let cohorts = shares.map((share) => Math.round(share * residents));
	world.data.population[world.municipality] = {
		cohorts,
		qualified: seedQualified(cohorts, AGE_BANDS),
	};
	return world;
}

/** A phase handler's context whose requests reach the real owners, as inside a tick. */
function contextFor(world: World): SystemContext {
	let request = (owner: "population" | "providers", asked: PopulationRequest | ProviderRequest) =>
		owner === "providers"
			? providers.resolve(world, asked as ProviderRequest)
			: population.resolve(world, asked as PopulationRequest);
	return { world, request: request as unknown as SystemContext["request"] };
}

/** Runs a day of healthcare, then the first day of the next month's spending and billing. */
function runMonth(world: World) {
	let context = contextFor(world);
	healthcare.phases.declare?.(context);
	healthcare.phases.allocate?.(context);
	world.data.time += MONTH - (world.data.time % MONTH);
	world.data.ledger.current = {};
	healthcare.phases.settle?.(context);
}

/** Whole currency moved for `reason` this month out of the player's account. */
function spent(world: World, reason: string): number {
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	return -(world.data.ledger.current[account]?.[reason] ?? 0) / 100;
}

describe("modules", () => {
	test("a ward gives beds only beside an emergency department on its campus", () => {
		let world = town(50_000);
		healthBuilding(world, "ward", 0);
		healthcare.phases.declare?.(contextFor(world));

		expect(clinicCare(world).capacity.inpatient).toBe(0);
		expect(clinicCare(world).blocked.inpatient).toBe(1_040);

		healthBuilding(world, "emergencyDepartment", 2);
		healthcare.phases.declare?.(contextFor(world));

		expect(clinicCare(world).capacity.inpatient).toBe(1_040);
		expect(clinicCare(world).blocked.inpatient).toBe(0);
	});

	test("a town without a hospital sends its hospital care to the province", () => {
		let world = town(5_000);
		healthBuilding(world, "healthCentre", 0);
		healthcare.phases.declare?.(contextFor(world));
		healthcare.phases.allocate?.(contextFor(world));
		let care = world.data.stats.healthcare;

		expect(care.byKind?.primary.treated).toBe(care.byKind?.primary.need);
		expect(care.byKind?.inpatient.referred).toBe(care.byKind?.inpatient.need);
		expect(care.unmet).toEqual({ unreached: 0, full: 0 });
		expect(care.firstBedReferral).toBe(world.data.time);
	});

	test("a city past the province's reach goes without the hospital care it lacks", () => {
		let world = town(200_000);
		healthBuilding(world, "healthCentre", 0);
		healthcare.phases.declare?.(contextFor(world));
		healthcare.phases.allocate?.(contextFor(world));
		let beds = world.data.stats.healthcare.byKind?.inpatient;

		expect(beds?.referred).toBeGreaterThan(0);
		expect((beds?.unreached ?? 0) + (beds?.full ?? 0)).toBeGreaterThan(beds?.referred ?? 0);
	});
});

describe("workdays lost", () => {
	/** Primary and inpatient care where `given` of each kind's need is treated. */
	function care(given: number) {
		let kind = { need: 100, treated: given * 100, referred: 0, unreached: 0, full: 0, blocked: 0 };
		return { primary: kind, inpatient: kind };
	}

	test("are none with every need treated and a few percent with none", () => {
		expect(workdaysLost(care(1))).toBe(0);
		expect(workdaysLost(care(0))).toBeCloseTo(
			WORKDAYS_LOST_UNTREATED.primary + WORKDAYS_LOST_UNTREATED.inpatient,
		);
		expect(workdaysLost(care(0.5))).toBeCloseTo(workdaysLost(care(0)) / 2);
	});

	test("count a bed given in another town as care given", () => {
		let referred = care(0);
		referred.inpatient = { ...referred.inpatient, referred: 100 };

		expect(workdaysLost(referred)).toBeCloseTo(WORKDAYS_LOST_UNTREATED.primary);
	});

	test("are published with the city's care, hospital beds in other towns counting", () => {
		let world = town(50_000);
		healthcare.phases.allocate?.(contextFor(world));

		let lost = world.data.stats.healthcare.workdaysLost ?? 0;

		expect(lost).toBeGreaterThan(WORKDAYS_LOST_UNTREATED.primary);
		expect(lost).toBeLessThan(WORKDAYS_LOST_UNTREATED.primary + WORKDAYS_LOST_UNTREATED.inpatient);
	});
});

describe("workdays lost to exposure", () => {
	test("rise by over half a percent in a city whose children live among uncollected waste", () => {
		let lost = (illness: number) => {
			let world = town(50_000);
			world.data.stats.employed = 20_000;
			world.data.waste = { ...startWaste(0), illness };
			healthcare.phases.allocate?.(contextFor(world));
			return world.data.stats.healthcare.workdaysLost ?? 0;
		};

		let rise = lost(0.99) - lost(0);

		expect(rise).toBeGreaterThan(0.005);
		expect(rise).toBeLessThan(0.01);
	});

	test("count nothing for a city without workers", () => {
		expect(exposureWorkdaysLost(100, 0)).toBe(0);
	});
});

describe("teaching", () => {
	test("supervising residents takes the specialists' teaching time from the city's clinical staff", () => {
		let world = town(50_000);
		healthBuilding(world, "ward", 0);
		let before = clinicCare(world).local;
		world.data.stats.higherEducation = {
			seats: 0,
			students: 0,
			staffed: 1,
			entrants: 0,
			graduates: {},
			funded: false,
			residency: {
				places: 130,
				residents: 100,
				entrants: 25,
				specialists: 60,
				needed: 0,
				teaching: 5,
			},
		};

		expect(clinicCare(world).local).toBeCloseTo(before - 5);
	});
});

describe("load", () => {
	test("a building's staff follow the care it gives, down to a minimum", () => {
		let world = town(500);
		let post = healthBuilding(world, "healthCentre", 0);
		world.data.stats.healthcare.load = { [post.id]: 0.1 };

		expect(staffingShare(world, post)).toBe(MIN_STAFFING_SHARE);

		world.data.stats.healthcare.load = { [post.id]: 0.7 };

		expect(staffingShare(world, post)).toBe(0.7);
	});

	test("a half-empty health centre spends about half its supplies", () => {
		let world = town(5_000);
		healthBuilding(world, "healthCentre", 0);
		runMonth(world);
		let load = Object.values(world.data.stats.healthcare.load ?? {})[0] ?? 0;

		expect(load).toBeGreaterThan(0.4);
		expect(load).toBeLessThan(0.6);
		expect(spent(world, "care-supplies")).toBeCloseTo(37_000 * load, -1);
	});
});

describe("charges", () => {
	test("public care is free unless the city enacts a charge", () => {
		let world = town(5_000);
		healthBuilding(world, "healthCentre", 0);
		runMonth(world);

		expect(world.data.stats.healthcare.claims.charged).toBe(0);

		let government = world.data.governments[world.data.player.government];
		if (government === undefined) throw new Error("The player has no government");
		government.policies["health-charges"] = {
			policy: "health-charges/copay",
			parameters: { copayShare: 0.2 },
			enactedAt: 0,
		};
		runMonth(world);

		expect(world.data.stats.healthcare.claims.charged).toBeGreaterThan(0);
	});

	test("a copay makes the uninsured skip some non-urgent care", () => {
		let world = town(5_000);
		healthBuilding(world, "healthCentre", 0);
		healthcare.phases.allocate?.(contextFor(world));
		let free = world.data.stats.healthcare.byKind?.primary.treated ?? 0;
		for (let government of Object.values(world.data.governments)) {
			government.policies["health-charges"] = {
				policy: "health-charges/full-fee",
				parameters: {},
				enactedAt: 0,
			};
		}
		healthcare.phases.allocate?.(contextFor(world));

		expect(world.data.stats.healthcare.byKind?.primary.treated).toBeLessThan(free);
	});
});

describe("costs", () => {
	test("a town of 5,000 pays for its primary care with a fraction of what it takes in", () => {
		let world = town(5_000);
		let centre = healthBuilding(world, "healthCentre", 0);
		runMonth(world);
		runMonth(world);
		let staff = Math.ceil(30 * staffingShare(world, centre));
		let wages = staff * world.data.config.prices.wage;
		let cost = wages + spent(world, "clinical-pay") + spent(world, "care-supplies") + 3_000;

		expect(world.data.stats.healthcare.byKind?.primary.treated).toBe(
			world.data.stats.healthcare.byKind?.primary.need,
		);
		expect(cost).toBeLessThan(5_000 * 20);
	});

	test("health posts serve a village of 1,000 for less than a health centre", () => {
		let village = town(1_000);
		healthBuilding(village, "clinic", 0);
		runMonth(village);

		expect(village.data.stats.healthcare.byKind?.primary.treated).toBe(
			village.data.stats.healthcare.byKind?.primary.need,
		);
		expect(spent(village, "care-supplies") + spent(village, "clinical-pay")).toBeLessThan(15_000);
	});
});

describe("upgrade", () => {
	test("a health post grows into a health centre on its site, paying the difference", () => {
		let world = town(5_000);
		let post = healthBuilding(world, "clinic", 0);
		let account = post.owner;
		let before = world.balance(account);
		world.transfer(world.data.city.external, account, 400_000_00, "founding-grant");
		let funded = world.balance(account);
		let upgraded = executeCommand(world, {
			type: "upgrade-building",
			actor: world.data.player.government,
			building: post.id,
			to: "healthCentre",
		});

		expect(isSuccess(upgraded)).toBe(true);
		expect(world.data.buildings[post.id]?.type).toBe("healthCentre");
		expect(funded - world.balance(account)).toBe(330_000_00);
		expect(funded).toBeGreaterThan(before);
	});

	test("a health post cannot become a building of another category or a cheaper one", () => {
		let world = town(5_000);
		let post = healthBuilding(world, "clinic", 0);
		world.transfer(world.data.city.external, post.owner, 2_000_000_00, "founding-grant");
		let actor = world.data.player.government;
		let toSchool = executeCommand(world, {
			type: "upgrade-building",
			actor,
			building: post.id,
			to: "school",
		});

		expect(isFailure(toSchool) && toSchool.error.code).toBe("not-an-upgrade");
	});
});
