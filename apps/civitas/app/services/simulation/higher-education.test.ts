/**
 * Tests for the higher institute's academic year: who applies from each year's secondary
 * graduates, how seats limit them, how students move on and leave, and what graduation awards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { HigherCohort } from "./higher-education";

import { applicants, DROPOUT, higherYear, INSTITUTE_SHARE, studentsOf } from "./higher-education";

/** A year's secondary graduates: mostly general, with each technical and the biology track. */
const GRADUATES: Readonly<Record<string, number>> = {
	primary: 900,
	secondary: 500,
	"secondary-computing": 100,
	"secondary-electrical": 60,
	"secondary-biology": 80,
	"secondary-sciences": 90,
};

describe("applicants", () => {
	test("are the institute's share of secondary graduates, none of them twice", () => {
		let applying = applicants(GRADUATES);
		let total = applying.reduce((sum, each) => sum + each.count, 0);
		let secondary = 500 + 100 + 60 + 80 + 90;

		expect(total).toBeLessThanOrEqual(Math.floor(secondary * INSTITUTE_SHARE));
		expect(total).toBeGreaterThan(Math.floor(secondary * INSTITUTE_SHARE) - 5);
		expect(applying.some((each) => each.from === "primary")).toBe(false);
		for (let from of Object.keys(GRADUATES)) {
			let taken = applying.filter((each) => each.from === from).reduce((s, e) => s + e.count, 0);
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

describe("the academic year", () => {
	test("admits applicants only while seats hold room", () => {
		let full = higherYear([], GRADUATES, 1_000);
		let tight = higherYear([], GRADUATES, 40);

		expect(full.entrants).toBe(studentsOf(full.roll));
		expect(full.entrants).toBeGreaterThan(100);
		expect(tight.entrants).toBe(40);
		expect(higherYear([], GRADUATES, 0).entrants).toBe(0);
	});

	test("moves students up a year, less those who leave, and graduates the final year", () => {
		let roll: HigherCohort[] = [
			{ programme: "nursing", from: "secondary-biology", year: 1, students: 100 },
			{ programme: "nursing", from: "secondary-biology", year: 3, students: 100 },
			{ programme: "teacher-training", from: "secondary", year: 3, students: 100 },
		];
		let year = higherYear(roll, {}, 1_000);

		expect(year.roll).toEqual([
			{ programme: "nursing", from: "secondary-biology", year: 2, students: 85 },
			{ programme: "teacher-training", from: "secondary", year: 4, students: 85 },
		]);
		expect(year.graduates).toEqual([
			{ from: "secondary-biology", to: "nurse", count: Math.round(100 * (1 - DROPOUT)) },
		]);
	});

	test("graduates about half of each entering class: three or four years of leaving", () => {
		let roll: HigherCohort[] = [
			{ programme: "higher-technician", from: "secondary", year: 1, students: 1_000 },
		];
		let awarded = 0;
		for (let close = 0; close < 4; close++) {
			let year = higherYear(roll, {}, 10_000);
			roll = year.roll;
			awarded += year.graduates.reduce((sum, each) => sum + each.count, 0);
		}

		expect(awarded).toBeGreaterThan(500);
		expect(awarded).toBeLessThan(650);
	});
});
