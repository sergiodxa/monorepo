/**
 * Tests for schools and clinics as systems: seats and care follow the qualified staff the city
 * has, a game without the staffing rule serves at full capacity, enrolment never exceeds seats,
 * and schools graduate pupils who then hold primary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { PopulationRequest } from "../population";
import type { ProviderRequest } from "../providers";
import type { SystemContext } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { MONTH, YEAR } from "../calendar";
import { executeCommand } from "../commands";
import { AGE_BANDS } from "../demography";
import { toCentavos } from "../money";
import { population } from "../population";
import { providers } from "../providers";
import { emptyQualified, seedQualified } from "../qualifications";
import { rollSize } from "../school-roll";
import { PRESETS } from "../settings";

import {
	education,
	PUPILS_PER_ROOM,
	SCHOOL_DAYS_PER_MONTH,
	schooling,
	trackPlaces,
} from "./education";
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
		expect(clinicCare(world)).toMatchObject({ capacity: { primary: 600 }, staffed: 1 });
	});

	test("without teachers or clinical staff they serve nobody", () => {
		let world = cityWithServices(false);

		expect(schooling(world).seats).toBe(0);
		expect(clinicCare(world).capacity.primary).toBe(0);
	});

	test("posts residents cannot fill are hired from the province within months, at a premium", () => {
		let world = cityWithServices(false);
		let context = contextFor(world);
		let monthly: number[] = [];
		for (let month = 0; month < 6; month++) {
			education.phases.settle?.(context);
			healthcare.phases.settle?.(context);
			monthly.push(schooling(world).seats);
		}
		let premium = Object.values(world.data.ledger.current).reduce(
			(sum, reasons) => sum + Math.min(0, reasons["regional-staff"] ?? 0),
			0,
		);

		expect(monthly[0]).toBeGreaterThan(0);
		expect(monthly[0]).toBeLessThan(300);
		expect(monthly.at(-1)).toBe(300);
		expect(clinicCare(world).capacity.primary).toBe(600);
		expect(world.data.stats.education.staff).toMatchObject({ local: 0, regional: 13 });
		expect(premium).toBeLessThan(0);
	});

	test("regional staff leave as residents qualify for their posts", () => {
		let world = cityWithServices(false);
		let context = contextFor(world);
		for (let month = 0; month < 6; month++) education.phases.settle?.(context);
		let residents = world.data.population[world.municipality];
		if (residents !== undefined) residents.qualified = seedQualified(residents.cohorts, AGE_BANDS);
		education.phases.settle?.(context);

		expect(world.data.stats.education.staff?.regional).toBe(0);
		expect(schooling(world).seats).toBe(300);
	});

	test("a game that staffs with anyone serves at full capacity", () => {
		let world = cityWithServices(false, "any");

		expect(schooling(world).seats).toBe(300);
		expect(clinicCare(world).capacity.primary).toBe(600);
	});
});

describe("providers", () => {
	test("each school and clinic gets one public provider, and a contract moves its costs", () => {
		let world = cityWithServices(true);
		let context = contextFor(world);
		education.phases.declare?.(context);
		healthcare.phases.declare?.(context);
		education.phases.declare?.(context);

		let all = Object.values(world.data.providers);
		expect(all.map((provider) => [provider.kind, provider.operator])).toEqual([
			["education", "public"],
			["health", "public"],
		]);
		let school = all[0];
		if (school === undefined) throw new Error("no school provider");

		let contracted = executeCommand(world, {
			type: "contract-provider",
			actor: world.data.player.government,
			provider: school.id,
			operator: "private",
		});

		expect(isSuccess(contracted)).toBe(true);
		expect(world.changes.flush()).toContainEqual({
			type: "provider",
			provider: { ...school, operator: "private", account: world.data.city.businesses },
		});
		expect(school.account).toBe(world.data.city.businesses);
		expect(world.data.buildings[school.buildings[0] ?? ""]?.owner).toBe(world.data.city.businesses);
	});
});

describe("access", () => {
	test("pupils and patients with no road to a school or clinic go unserved, and say why", () => {
		let world = cityWithServices(true);
		let home = serviceBuilding(world, "school", 0);
		home.type = "house";
		home.x = world.data.config.width - 1;
		home.y = world.data.config.height - 1;
		home.residents = 10_000;
		let context = contextFor(world);

		education.phases.allocate?.(context);
		healthcare.phases.allocate?.(context);

		let { education: schools, healthcare: clinics } = world.data.stats;
		expect(schools.enrolled).toBe(0);
		expect(schools.unmet).toEqual({ unreached: schools.students, full: 0 });
		expect(clinics.treated).toBe(0);
		expect(clinics.byKind?.primary.unreached).toBe(clinics.byKind?.primary.need);
		expect(clinics.referred).toBe(clinics.demand - clinics.unmet.unreached);
	});

	test("while nobody is housed, every school and clinic is within reach", () => {
		let world = cityWithServices(true);
		education.phases.allocate?.(contextFor(world));

		expect(world.data.stats.education.enrolled).toBe(300);
		expect(world.data.stats.education.unmet.full).toBe(world.data.stats.education.students - 300);
	});
});

describe("per-student funding", () => {
	test("pays private schools once per enrolled pupil, and public ones nothing", () => {
		let world = cityWithServices(true);
		let context = contextFor(world);
		let actor = world.data.player.government;
		education.phases.declare?.(context);
		executeCommand(world, {
			type: "enact-policy",
			actor,
			policy: "school-funding/per-student-payment",
		});
		world.data.time = MONTH;
		education.phases.allocate?.(context);

		education.phases.settle?.(context);
		expect(world.data.stats.education.funding).toEqual({
			enrolled: 300,
			funded: 0,
			scholarships: 0,
		});

		let school = Object.values(world.data.providers)[0];
		if (school === undefined) throw new Error("no school provider");
		executeCommand(world, {
			type: "contract-provider",
			actor,
			provider: school.id,
			operator: "private",
		});
		let before = world.balance(world.data.city.businesses);
		education.phases.settle?.(context);

		expect(world.data.stats.education.funding).toEqual({
			enrolled: 300,
			funded: 300,
			scholarships: 0,
		});
		expect(world.balance(world.data.city.businesses) - before).toBe(300 * 18_000);
	});
});

describe("campus rooms", () => {
	test("a school's laboratory and computer lab give places, and only a technical school workshops", () => {
		let world = cityWithServices(true);

		expect(trackPlaces(world)).toEqual({
			laboratory: PUPILS_PER_ROOM,
			computerLab: PUPILS_PER_ROOM,
			workshop: 0,
		});

		serviceBuilding(world, "technicalSchool", 6);
		expect(trackPlaces(world).workshop).toBe(4 * PUPILS_PER_ROOM);
	});
});

describe("scholarships", () => {
	test("pay private schools each tier's increment for the last exams' scholars", () => {
		let world = cityWithServices(true);
		let actor = world.data.player.government;
		executeCommand(world, { type: "enact-policy", actor, policy: "scholarships/merit-tiers" });
		world.data.stats.education.exams.scholars = { merit: 10, excellence: 2 };
		let context = contextFor(world);
		education.phases.declare?.(context);
		let school = Object.values(world.data.providers).find((p) => p.kind === "education");
		if (school === undefined) throw new Error("no school provider");
		executeCommand(world, {
			type: "contract-provider",
			actor,
			provider: school.id,
			operator: "private",
		});
		let before = world.balance(world.data.city.businesses);
		world.data.time = MONTH;

		education.phases.settle?.(context);

		let paid = 10 * toCentavos(60) + 2 * toCentavos(120);
		expect(world.data.stats.education.funding.scholarships).toBe(paid);
		expect(world.balance(world.data.city.businesses) - before).toBe(paid);
	});
});

describe("school transport", () => {
	test("public buses bill the government for every pupil-km beyond walking reach", () => {
		let world = cityWithServices(true);
		let actor = world.data.player.government;
		executeCommand(world, { type: "enact-policy", actor, policy: "school-transport/public-buses" });
		let context = contextFor(world);
		education.phases.allocate?.(context);
		world.data.stats.education.transport = { carried: 10, km: 100, paid: 0 };
		let government = world.data.governments[actor]?.account ?? "";
		let before = world.balance(government);

		education.phases.settle?.(context);

		let cost = toCentavos(100 * 2 * SCHOOL_DAYS_PER_MONTH * 0.25);
		expect(world.data.stats.education.transport?.paid).toBe(cost);
		expect(before - world.balance(government)).toBeGreaterThanOrEqual(cost);
		expect(world.data.ledger.current[government]?.["school-transport"]).toBe(-cost);
	});

	test("family-paid buses bill households, and no buses bill nobody", () => {
		let world = cityWithServices(true);
		let actor = world.data.player.government;
		let context = contextFor(world);
		education.phases.allocate?.(context);
		world.data.stats.education.transport = { carried: 10, km: 100, paid: 0 };
		education.phases.settle?.(context);
		expect(world.data.stats.education.transport?.paid).toBe(0);

		executeCommand(world, { type: "enact-policy", actor, policy: "school-transport/family-paid" });
		let { external, households } = world.data.city;
		world.transfer(external, households, toCentavos(100_000), "migrant-savings");
		education.phases.settle?.(context);
		expect(world.data.ledger.current[households]?.["school-transport"]).toBeLessThan(0);
	});

	test("without buses no pupil is carried, since every trip is within walking reach", () => {
		let world = cityWithServices(true);
		education.phases.allocate?.(contextFor(world));

		expect(world.data.stats.education.transport).toEqual({ carried: 0, km: 0, paid: 0 });
	});
});

describe("education", () => {
	test("enrols no more pupils than it has seats, and seats them grade by grade", () => {
		let world = cityWithServices(true);
		world.data.time = MONTH;

		education.phases.allocate?.(contextFor(world));

		let stats = world.data.stats.education;
		expect(stats.enrolled).toBe(300);
		expect(stats.enrolled).toBeLessThanOrEqual(stats.capacity);
		expect(rollSize(world.data.schools)).toBeGreaterThan(0);
		expect(rollSize(world.data.schools)).toBeLessThanOrEqual(stats.enrolled + 12);
	});

	test("closes the academic year with exams, and graduates primary", () => {
		let world = cityWithServices(true);
		let context = contextFor(world);
		world.data.time = MONTH;
		education.phases.allocate?.(context);
		let before = world.data.population[world.municipality]?.qualified.primary?.[1] ?? 0;
		world.data.time = YEAR;

		education.phases.allocate?.(context);

		let { exams } = world.data.stats.education;
		expect(exams.sitting).toBeGreaterThan(0);
		expect(exams.promoted + exams.repeating + exams.droppedOut).toBe(exams.sitting);
		expect(exams.graduates.primary).toBeGreaterThan(0);
		let after = world.data.population[world.municipality]?.qualified.primary?.[1] ?? 0;
		expect(after).toBeGreaterThan(before);
	});

	test("keeps the year before's exams when a new academic year closes", () => {
		let world = cityWithServices(true);
		let context = contextFor(world);
		world.data.time = MONTH;
		education.phases.allocate?.(context);
		world.data.time = YEAR;
		education.phases.allocate?.(context);
		let first = structuredClone(world.data.stats.education.exams);
		world.data.time = 2 * YEAR;

		education.phases.allocate?.(context);

		expect(world.data.stats.education.previousExams).toEqual(first);
		expect(world.data.stats.education.exams.sitting).toBeGreaterThan(0);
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

/** A phase handler's context whose requests reach the real owners, as inside a tick. */
function contextFor(world: World): SystemContext {
	let request = (owner: "population" | "providers", asked: PopulationRequest | ProviderRequest) =>
		owner === "providers"
			? providers.resolve(world, asked as ProviderRequest)
			: population.resolve(world, asked as PopulationRequest);
	return { world, request: request as unknown as SystemContext["request"] };
}
