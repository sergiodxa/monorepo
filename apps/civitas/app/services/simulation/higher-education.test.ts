/**
 * Tests for higher education's academic year: who applies to each tier from the year's
 * secondary graduates, how seats limit them, how students move on and leave, what graduation
 * awards, and how a building's seats split over the programmes it teaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { HigherCohort } from "./higher-education";

import {
	DROPOUT,
	PRIVATE_SHARE,
	PROGRAMMES,
	privateShare,
	splitPrivate,
	TIER_SHARE,
	admit,
	advance,
	applicants,
	countOf,
	programmeOf,
	seatsByProgramme,
	studentsOf,
} from "./higher-education";
import { QUALIFICATIONS } from "./qualifications";

/** A year's secondary graduates: mostly general, with each technical and the biology track. */
const GRADUATES: Readonly<Record<string, number>> = {
	primary: 900,
	secondary: 500,
	"secondary-computing": 100,
	"secondary-electrical": 60,
	"secondary-biology": 80,
	"secondary-sciences": 90,
};

/** Secondary graduates in `GRADUATES`. */
const SECONDARY_GRADUATES = 500 + 100 + 60 + 80 + 90;

/** Applicants to programmes of `tier`. */
function tierCount(tier: "institute" | "university"): number {
	return countOf(
		applicants(GRADUATES).filter((each) => programmeOf(each.programme)?.tier === tier),
	);
}

describe("applicants", () => {
	test("are each tier's share of secondary graduates, none of them twice", () => {
		for (let tier of ["institute", "university"] as const) {
			let wanted = Math.floor(SECONDARY_GRADUATES * TIER_SHARE[tier]);
			expect(tierCount(tier)).toBeLessThanOrEqual(wanted);
			expect(tierCount(tier)).toBeGreaterThan(wanted - 5);
		}
		let applying = applicants(GRADUATES);

		expect(applying.some((each) => each.from === "primary")).toBe(false);
		for (let from of Object.keys(GRADUATES)) {
			let taken = countOf(applying.filter((each) => each.from === from));
			expect(taken).toBeLessThanOrEqual(GRADUATES[from] ?? 0);
		}
	});

	test("send nurses only from the biology track", () => {
		let nursing = applicants(GRADUATES).filter((each) => each.programme === "nursing");

		expect(nursing.length).toBeGreaterThan(0);
		expect(nursing.every((each) => each.from === "secondary-biology")).toBe(true);
		expect(applicants({ secondary: 1_000 }).some((each) => each.programme === "nursing")).toBe(
			false,
		);
	});
});

describe("admission", () => {
	test("admits applicants only while a programme's seats hold room, and names who found none", () => {
		let applying = applicants(GRADUATES).filter((each) => each.programme === "engineering");
		let wanting = countOf(applying);
		let roomy = admit([], applying, new Map([["engineering", 1_000]]));
		let tight = admit(
			[{ programme: "engineering", from: "secondary", year: 2, students: 80 }],
			applying,
			new Map([["engineering", 100]]),
		);

		expect(countOf(roomy.admitted)).toBe(wanting);
		expect(roomy.unplaced).toEqual([]);
		expect(countOf(tight.admitted)).toBe(20);
		expect(countOf(tight.unplaced)).toBe(wanting - 20);
		expect(studentsOf(tight.roll)).toBe(100);
		expect(countOf(admit([], applying, new Map()).unplaced)).toBe(wanting);
	});

	test("every programme awards a qualification, and each tier's shares add up to one", () => {
		for (let programme of PROGRAMMES) {
			expect(Object.hasOwn(QUALIFICATIONS, programme.awards)).toBe(true);
		}
		for (let tier of ["institute", "university"]) {
			let shares = PROGRAMMES.filter((programme) => programme.tier === tier);
			expect(shares.reduce((sum, programme) => sum + programme.share, 0)).toBeCloseTo(1);
		}
	});

	test("splits a building's seats over its programmes by their shares", () => {
		let seats = seatsByProgramme(3_000, ["engineering", "economics-law"]);
		let faculties = seatsByProgramme(3_000, [
			"engineering",
			"economics-law",
			"computing",
			"exact-sciences",
		]);

		expect(seats.get("engineering")).toBeCloseTo(1_125);
		expect(seats.get("economics-law")).toBeCloseTo(1_875);
		expect(faculties.get("computing")).toBeCloseTo(433.33, 1);
		expect(faculties.get("exact-sciences")).toBeCloseTo(166.67, 1);
		expect(seatsByProgramme(900, ["nursing"]).get("nursing")).toBe(900);
	});
});

describe("the academic year", () => {
	test("moves students up a year, less those who leave, and graduates the final year", () => {
		let roll: HigherCohort[] = [
			{ programme: "nursing", from: "secondary-biology", year: 1, students: 100 },
			{ programme: "nursing", from: "secondary-biology", year: 3, students: 100 },
			{ programme: "teacher-training", from: "secondary", year: 3, students: 100 },
		];
		let year = advance(roll);

		expect(year.roll).toEqual([
			{ programme: "nursing", from: "secondary-biology", year: 2, students: 85 },
			{ programme: "teacher-training", from: "secondary", year: 4, students: 85 },
		]);
		expect(year.graduates).toEqual([
			{
				programme: "nursing",
				from: "secondary-biology",
				to: "nurse",
				count: Math.round(100 * (1 - DROPOUT)),
			},
		]);
	});

	test("graduates about half of a three-year class and under half of a five-year one", () => {
		let graduatesOf = (programme: string, years: number) => {
			let roll: HigherCohort[] = [{ programme, from: "secondary", year: 1, students: 1_000 }];
			let awarded = 0;
			for (let close = 0; close < years; close++) {
				let year = advance(roll);
				roll = year.roll;
				awarded += countOf(year.graduates);
			}
			return awarded;
		};

		expect(graduatesOf("higher-technician", 3)).toBeGreaterThan(500);
		expect(graduatesOf("higher-technician", 3)).toBeLessThan(650);
		expect(graduatesOf("engineering", 5)).toBeGreaterThan(400);
		expect(graduatesOf("engineering", 5)).toBeLessThan(470);
	});
});

describe("private universities", () => {
	test("draw from the lower middle class up, never more than a fifth of applicants", () => {
		expect(privateShare(undefined)).toBe(0);
		expect(privateShare([10, 10, 10, 0, 0, 0, 0, 0])).toBe(0);
		expect(privateShare([0, 0, 0, 100, 0, 0, 0, 0])).toBeCloseTo(0.2);
		expect(privateShare([90, 0, 0, 10, 0, 0, 0, 0])).toBeCloseTo(0.03);
		expect(privateShare([0, 0, 0, 0, 0, 0, 0, 1])).toBe(PRIVATE_SHARE);
	});

	test("take their share only of the programmes they teach", () => {
		let split = splitPrivate(
			[
				{ programme: "economics-law", from: "secondary", count: 100 },
				{ programme: "engineering", from: "secondary", count: 100 },
			],
			new Map([["economics-law", 500]]),
			0.2,
		);

		expect(split.going).toEqual([{ programme: "economics-law", from: "secondary", count: 20 }]);
		expect(split.staying).toEqual([
			{ programme: "economics-law", from: "secondary", count: 80 },
			{ programme: "engineering", from: "secondary", count: 100 },
		]);
	});
});
