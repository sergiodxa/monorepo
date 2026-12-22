/**
 * Tests for institutes and universities in a town: seats within reach, the academic year's close
 * that admits and graduates students, those who leave to study and come back, regional students,
 * graduates leaving for want of work, and the governments that pay to run them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { GameSettings } from "../settings";
import type { Building } from "../types";
import type { World } from "../world";

import { DAY, MONTH, YEAR } from "../calendar";
import { AGE_BANDS } from "../demography";
import { PRIVATE_SHARE, studentsOf } from "../higher-education";
import { population } from "../population";
import { qualifiedWorkers, seedQualified } from "../qualifications";
import { PRESETS } from "../settings";
import { BUENOS_AIRES_MIX, splitByClass } from "../social-classes";

import {
	collegePayer,
	DRAIN_SHARE,
	higherEducation,
	INSTITUTE_FUNDED_FROM,
	REGIONAL_SUPERVISION,
	RESIDENTS_PER_SPECIALIST,
	RETURN_SHARE,
	residencyOf,
	TEACHING_TIME_SHARE,
	STUDENTS_PER_PHYSICIAN,
	UNIVERSITY_FUNDED_FROM,
} from "./higher-education";

/** A town of `residents` with nobody housed, where any staff is allowed unless `staffing`. */
function town(
	residents: number,
	staffing: "any" | "qualified" = "any",
	settings: Partial<GameSettings> = {},
): World {
	let world = createSmallWorld({ settings: { ...PRESETS.realistic, staffing, ...settings } }).world;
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
	return place(world, "institute", x, 40);
}

/** An operating, served building of `type` at `x` with `workers`, owned by the player's government. */
function place(world: World, type: string, x: number, workers: number): Building {
	let shape = world.content.buildings[type];
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y: 10,
		width: shape?.width ?? 1,
		height: shape?.height ?? 1,
		owner: world.data.governments[world.data.player.government]?.account ?? "",
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers,
	};
	world.addBuilding(building);
	return building;
}

/** Runs the system's phases at `time`, the day after when it closes a year, resolving population requests. */
function allocateAt(world: World, time: number) {
	world.data.time = time > 0 && time % YEAR === 0 ? time + DAY : time;
	let context = {
		world,
		request: ((owner: string, request: never) =>
			owner === "population" ? population.resolve(world, request) : 0) as never,
	};
	higherEducation.phases.declare?.(context);
	higherEducation.phases.allocate?.(context);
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
		expect(small.data.stats.higherEducation?.grant ?? 0).toBe(0);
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

/** Residents of the town. */
function residents(world: World): number {
	return (world.data.population[world.municipality]?.cohorts ?? []).reduce((a, b) => a + b, 0);
}

describe("students and universities", () => {
	test("send university applicants away to study when no university is within reach", () => {
		let world = town(20_000);
		world.data.stats.education.exams.graduates = { secondary: 600 };
		let before = residents(world);
		allocateAt(world, YEAR);
		let left = world.data.stats.higherEducation?.leftToStudy ?? 0;

		expect(left).toBeGreaterThan(150);
		expect(world.data.stats.higherEducation?.away).toBe(left);
		expect(residents(world)).toBe(before - left);
	});

	test("bring back up to 40% of those who graduate away, as jobs asking for their degree open", () => {
		let world = town(20_000);
		place(world, "officeTower", 40, 6_000);
		world.data.stats.education.exams.graduates = { secondary: 600 };
		allocateAt(world, YEAR);
		world.data.stats.education.exams.graduates = {};
		let returned = 0;
		for (let close = 2; close <= 7; close++) {
			allocateAt(world, close * YEAR);
			returned += world.data.stats.higherEducation?.returned ?? 0;
		}
		let left = 198;

		expect(returned).toBeGreaterThan(0);
		expect(returned).toBeLessThanOrEqual(Math.ceil(left * RETURN_SHARE));
		expect(world.data.stats.higherEducation?.away).toBe(0);
	});

	test("keep every student at home when students do not move", () => {
		let world = town(20_000, "any", { studentMigration: "ignored" });
		world.data.stats.education.exams.graduates = { secondary: 600 };
		let before = residents(world);
		allocateAt(world, YEAR);

		expect(residents(world)).toBe(before);
		expect(world.data.studyingAway ?? []).toEqual([]);
	});

	test("admit the city's graduates, send those wanting medicine away, and fill free seats from the region", () => {
		let world = town(20_000);
		place(world, "university", 20, 200);
		place(world, "midrise", 40, 0);
		world.data.stats.education.exams.graduates = { secondary: 600 };
		allocateAt(world, YEAR);
		let stats = world.data.stats.higherEducation;

		expect(stats?.leftToStudy).toBe(Math.round(198 * 0.1));
		expect(stats?.regional ?? 0).toBeGreaterThan(0);
		expect(stats?.regional ?? 0).toBeLessThanOrEqual(70);
		expect(stats?.students).toBe(stats?.entrants);
	});

	test("let graduates with no job asking for their degree leave the city", () => {
		let world = town(20_000);
		place(world, "university", 20, 200);
		world.data.higherRoll = [
			{ programme: "engineering", from: "secondary", year: 5, students: 100 },
		];
		world.data.stats.education.exams.graduates = {};
		allocateAt(world, YEAR);
		let stats = world.data.stats.higherEducation;

		expect(stats?.graduates.engineer).toBe(85);
		expect(stats?.drained).toBe(Math.round(85 * DRAIN_SHARE));
	});

	test("name the government paying a college's card, or none when the city pays", () => {
		let small = town(UNIVERSITY_FUNDED_FROM - 1_000);
		let large = town(UNIVERSITY_FUNDED_FROM + 10_000);
		let own = town(UNIVERSITY_FUNDED_FROM + 10_000, "any", { universityFunding: "city" });

		expect(collegePayer(small, "university")).toBeNull();
		expect(collegePayer(own, "university")).toBeNull();
		expect(collegePayer(large, "university")).toEqual(expect.any(String));
		expect(collegePayer(large, "university")).not.toBe(large.data.player.government);
		expect(collegePayer(large, "privateUniversity")).toBeUndefined();
		expect(collegePayer(large, "school")).toBeUndefined();
	});

	test("are paid to run by the nation in a city of 30,000, unless the city pays", () => {
		let paidBy = (funding: "nation" | "city", residents = UNIVERSITY_FUNDED_FROM + 10_000) => {
			let world = town(residents, "any", { universityFunding: funding });
			place(world, "university", 20, 200);
			allocateAt(world, MONTH);
			higherEducation.phases.settle?.({ world, request: (() => 0) as never });
			return world.data.stats.higherEducation?.grant ?? 0;
		};

		expect(UNIVERSITY_FUNDED_FROM).toBe(30_000);
		expect(paidBy("nation")).toBeGreaterThan(0);
		expect(paidBy("nation", UNIVERSITY_FUNDED_FROM - 1_000)).toBe(0);
		expect(paidBy("city")).toBe(0);
	});
});

describe("faculties of medicine", () => {
	/** Seats for medicine in a town of 20,000 with a faculty, and a hospital ward when `ward`. */
	function medicineSeats(ward: boolean, staffing: "any" | "qualified"): number {
		let world = town(20_000, staffing);
		place(world, "medicalSchool", 20, 120);
		if (ward) place(world, "ward", 40, 76);
		allocateAt(world, MONTH);
		return world.data.stats.higherEducation?.seats ?? 0;
	}

	test("teach nobody without an operating hospital ward", () => {
		expect(medicineSeats(false, "any")).toBe(0);
	});

	test("seat as many students as the town's physicians supervise", () => {
		let world = town(20_000, "qualified");
		let physicians = qualifiedWorkers(
			world.data.population[world.municipality]?.qualified ?? {},
			AGE_BANDS,
			"physician",
		);

		expect(medicineSeats(true, "any")).toBe(1_200);
		expect(medicineSeats(true, "qualified")).toBe(Math.floor(physicians * STUDENTS_PER_PHYSICIAN));
	});

	test("qualify the sixth year as physicians, who stay while clinical posts are open", () => {
		let world = town(20_000);
		place(world, "medicalSchool", 20, 120);
		place(world, "ward", 40, 76);
		world.data.stats.healthcare.staff = { needed: 500, local: 100, regional: 0 };
		world.data.higherRoll = [{ programme: "medicine", from: "secondary", year: 6, students: 100 }];
		world.data.stats.education.exams.graduates = {};
		allocateAt(world, YEAR);
		let stats = world.data.stats.higherEducation;

		expect(stats?.graduates.physician).toBe(85);
		expect(stats?.drained).toBe(0);
	});
});

describe("private universities", () => {
	/** A town of 100,000 in Buenos Aires's class mix, with a private university and room to live. */
	function withPrivate(): World {
		let world = town(100_000);
		let residents = world.data.population[world.municipality];
		if (residents !== undefined) {
			residents.classes = splitByClass(
				residents.cohorts.reduce((sum, count) => sum + count, 0),
				BUENOS_AIRES_MIX,
			);
		}
		place(world, "privateUniversity", 20, 150);
		return world;
	}

	/** The town's households and the firm's balances, with the month's settle run at `time`. */
	function settleAt(world: World, time: number) {
		world.data.time = time;
		higherEducation.phases.settle?.({ world, request: (() => 0) as never });
	}

	test("take up to a fifth of applicants to what they teach, paid for by tuition", () => {
		let world = withPrivate();
		world.data.stats.education.exams.graduates = { secondary: 3_000 };
		allocateAt(world, YEAR);
		let enrolled = studentsOf(world.data.privateRoll ?? []);
		let taught = 990 * (0.45 + 0.13);

		expect(enrolled).toBeGreaterThan(0);
		expect(enrolled).toBeLessThanOrEqual(Math.ceil(taught * PRIVATE_SHARE) + 10);
		world.transfer(world.data.city.external, world.data.city.households, 10_000_000_000, "test");
		settleAt(world, YEAR + MONTH);

		expect(world.data.stats.higherEducation?.tuition ?? 0).toBeGreaterThan(0);
		expect(world.data.stats.higherEducation?.grant ?? 0).toBe(0);
	});

	test("announce a year ahead that they close after two short intakes, then move their students", () => {
		let world = withPrivate();
		world.data.privateRoll = [
			{ programme: "economics-law", from: "secondary", year: 2, students: 50 },
		];
		world.data.stats.education.exams.graduates = {};
		allocateAt(world, YEAR);

		expect(world.data.stats.higherEducation?.shortIntake).toBe(1);
		allocateAt(world, 2 * YEAR);
		let campus = Object.values(world.data.privateCampuses ?? {})[0];

		expect(world.data.stats.higherEducation?.shortIntake).toBe(0);

		expect(campus?.closing).toBe(3 * YEAR + DAY);
		expect(world.data.stats.higherEducation?.closing).toHaveLength(1);

		allocateAt(world, 3 * YEAR - MONTH);
		expect(campus?.closed).toBe(false);
		allocateAt(world, 3 * YEAR);

		expect(campus?.closed).toBe(true);
		expect(world.data.privateRoll ?? []).toEqual([]);
		expect(world.data.stats.higherEducation?.transferred).toBeGreaterThan(0);
	});
});

describe("residencies", () => {
	test("have places on the wards, one per eight beds, as far as specialists supervise", () => {
		let any = town(20_000);
		place(any, "ward", 40, 76);
		let qualified = town(20_000, "qualified");
		place(qualified, "ward", 40, 76);
		let { specialists } = residencyOf(qualified);

		expect(residencyOf(town(20_000)).places).toBe(0);
		expect(residencyOf(any).places).toBe(130);
		expect(residencyOf(qualified).places).toBe(
			Math.min(130, Math.max(specialists * RESIDENTS_PER_SPECIALIST, 33)),
		);
	});

	test("take young physicians in and qualify those who finish as specialists", () => {
		let world = town(20_000);
		place(world, "ward", 40, 76);
		world.data.higherRoll = [{ programme: "residency", from: "physician", year: 4, students: 20 }];
		world.data.stats.education.exams.graduates = {};
		allocateAt(world, YEAR);
		let stats = world.data.stats.higherEducation;

		expect(stats?.graduates.specialist).toBe(17);
		expect(stats?.residency?.entrants ?? 0).toBeGreaterThan(0);
		expect(stats?.residency?.residents).toBe(stats?.residency?.entrants);
		expect(stats?.residency?.teaching).toBeCloseTo(
			((stats?.residency?.residents ?? 0) / RESIDENTS_PER_SPECIALIST) * TEACHING_TIME_SHARE,
		);
		expect(stats?.students).toBe(0);
	});

	test("start in a city with a ward and no specialists, supervised by the region's", () => {
		let world = town(20_000, "qualified");
		place(world, "ward", 40, 76);
		let qualified = world.data.population[world.municipality]?.qualified;
		if (qualified !== undefined) qualified.specialist = (qualified.specialist ?? []).map(() => 0);
		world.data.stats.education.exams.graduates = {};
		allocateAt(world, YEAR);
		let residency = world.data.stats.higherEducation?.residency;

		expect(residency?.specialists).toBe(0);
		expect(residency?.places).toBe(Math.ceil(130 * REGIONAL_SUPERVISION));
		expect(residency?.entrants ?? 0).toBeGreaterThan(0);
		expect(residency?.teaching).toBe(0);
	});

	test("count the specialists surgery and intensive care need", () => {
		let world = town(20_000);
		place(world, "operatingTheatres", 40, 24);
		place(world, "intensiveCareUnit", 50, 34);

		expect(residencyOf(world).needed).toBe(Math.ceil((24 + 34) * 0.25));
	});
});
