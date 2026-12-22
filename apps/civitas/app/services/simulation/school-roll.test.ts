/**
 * Tests for the school roll: an academic year accounts for every pupil, the last grade of each
 * stage graduates with its qualification, upper secondary splits by track, and the progression
 * rule decides how many repeat.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { SchoolGrade } from "./types";

import {
	DEFAULT_PROGRESSION,
	enrolArrivals,
	rollSize,
	SCORE_EDGES,
	seedRoll,
	TRACK_CHOICE,
	yearEnd,
} from "./school-roll";

/** A roll with 100 pupils in every grade, taught the full curriculum. */
function fullRoll() {
	return seedRoll(() => 100, 1);
}

describe("yearEnd", () => {
	test("every pupil who sits exams is promoted, repeats or leaves", () => {
		let roll = fullRoll();
		let { roll: next, results } = yearEnd(
			roll,
			100,
			1,
			DEFAULT_PROGRESSION,
			createRandom("roll-1"),
		);

		expect(results.sitting).toBe(rollSize(roll));
		expect(results.promoted + results.repeating + results.droppedOut).toBe(results.sitting);
		expect(rollSize(next)).toBe(
			results.sitting + 100 - results.droppedOut - upperGraduates(results),
		);
	});

	test("primary and every secondary track graduate with their own qualification", () => {
		let { results } = yearEnd(fullRoll(), 0, 1, DEFAULT_PROGRESSION, createRandom("roll-2"));

		expect(results.graduates.primary).toBeGreaterThan(0);
		expect(results.graduates.secondary).toBeGreaterThan(0);
		expect(results.graduates["secondary-computing"]).toBeGreaterThan(0);
	});

	test("pupils finishing lower secondary choose upper-secondary tracks", () => {
		let { roll } = yearEnd(fullRoll(), 0, 1, DEFAULT_PROGRESSION, createRandom("roll-3"));
		let entering = roll.filter((grade) => grade.stage === "upper-secondary" && grade.grade === 1);

		expect(entering.map((grade) => grade.track)).toEqual(
			expect.arrayContaining(Object.keys(TRACK_CHOICE)),
		);
	});

	test("automatic progression promotes everyone, and a strict rule holds more pupils back", () => {
		let roll = fullRoll();
		let automatic = yearEnd(
			roll,
			0,
			0.6,
			{ ...DEFAULT_PROGRESSION, rule: "automatic" },
			createRandom("roll-4"),
		);
		let strict = yearEnd(
			roll,
			0,
			0.6,
			{ ...DEFAULT_PROGRESSION, rule: "strict" },
			createRandom("roll-4"),
		);
		let lenient = yearEnd(roll, 0, 0.6, DEFAULT_PROGRESSION, createRandom("roll-4"));

		expect(automatic.results.repeating).toBe(0);
		expect(strict.results.repeating).toBeGreaterThan(lenient.results.repeating);
	});

	test("pupils whose exams reach a scholarship tier are counted by the highest tier", () => {
		let tiers = [
			{ id: "merit", minScore: 90 },
			{ id: "excellence", minScore: 95 },
		];
		let { results } = yearEnd(fullRoll(), 0, 1, DEFAULT_PROGRESSION, createRandom("roll-6"), tiers);
		let none = yearEnd(fullRoll(), 0, 1, DEFAULT_PROGRESSION, createRandom("roll-6"));

		expect(results.scholars?.merit).toBeGreaterThan(0);
		expect(results.scholars?.excellence).toBeGreaterThan(0);
		expect(results.scholars?.merit).toBeGreaterThan(results.scholars?.excellence ?? 0);
		expect(none.results.scholars).toEqual({});
	});

	test("a roll saved with one band fewer splits its top band and keeps every pupil", () => {
		let older = fullRoll().map((grade) => {
			let top = (grade.bands.at(-1) ?? 0) + (grade.bands.at(-2) ?? 0);
			return { ...grade, bands: [...grade.bands.slice(0, -2), top] };
		});
		let { results, roll } = yearEnd(older, 0, 1, DEFAULT_PROGRESSION, createRandom("roll-7"));

		expect(results.sitting).toBe(rollSize(older));
		expect(roll.every((grade) => grade.bands.length === SCORE_EDGES.length - 1)).toBe(true);
	});

	test("pupils whose track has no room left take the general track", () => {
		let finishing = seedRoll((age) => (age === 14 ? 200 : 0), 1);
		let automatic = { ...DEFAULT_PROGRESSION, rule: "automatic" as const };
		let free = yearEnd(finishing, 0, 1, automatic, createRandom("roll-8"));
		let none = { laboratory: 10_000, computerLab: 10_000, workshop: 0 };
		let blocked = yearEnd(finishing, 0, 1, automatic, createRandom("roll-8"), [], none);
		let few = { ...none, workshop: 5 };
		let limited = yearEnd(finishing, 0, 1, automatic, createRandom("roll-8"), [], few);
		let workshopTracks = ["electrical", "mechanical", "construction"];

		expect(entering(free.roll, workshopTracks)).toBeGreaterThan(5);
		expect(entering(blocked.roll, workshopTracks)).toBe(0);
		expect(blocked.results.withoutRoom).toBe(entering(free.roll, workshopTracks));
		expect(entering(blocked.roll, ["general"])).toBe(
			entering(free.roll, ["general"]) + entering(free.roll, workshopTracks),
		);
		expect(entering(limited.roll, workshopTracks)).toBe(5);
		expect(rollSize(limited.roll)).toBe(rollSize(free.roll));
	});

	test("better instruction passes more pupils", () => {
		let roll = fullRoll();
		let weak = yearEnd(
			roll,
			0,
			0.5,
			{ ...DEFAULT_PROGRESSION, rule: "strict" },
			createRandom("roll-5"),
		);
		let strong = yearEnd(
			roll,
			0,
			1.1,
			{ ...DEFAULT_PROGRESSION, rule: "strict" },
			createRandom("roll-5"),
		);

		expect(strong.results.promoted).toBeGreaterThan(weak.results.promoted);
	});
});

/** Graduates of upper secondary, every track counted, who leave the roll. */
function upperGraduates(results: { graduates: Record<string, number> }): number {
	return Object.entries(results.graduates)
		.filter(([qualification]) => qualification !== "primary")
		.reduce((total, [, count]) => total + count, 0);
}

/** Pupils starting upper secondary in `tracks`. */
function entering(roll: ReadonlyArray<SchoolGrade>, tracks: ReadonlyArray<string>): number {
	return roll
		.filter((grade) => grade.stage === "upper-secondary" && grade.grade === 1)
		.filter((grade) => tracks.includes(grade.track ?? ""))
		.reduce((total, grade) => total + grade.bands.reduce((sum, count) => sum + count, 0), 0);
}

describe("enrolArrivals", () => {
	test("places children who moved in in the grade for their age", () => {
		let roll = seedRoll((age) => (age === 6 ? 100 : 0), 1);
		let next = enrolArrivals(roll, () => 100, 1);
		let last = next
			.filter((grade) => grade.stage === "upper-secondary" && grade.grade === 3)
			.reduce((total, grade) => total + grade.bands.reduce((a, b) => a + b, 0), 0);

		expect(rollSize(next)).toBe(1_200);
		expect(last).toBe(100);
	});

	test("adds nobody to grades already holding their age's pupils", () => {
		let roll = fullRoll();

		expect(enrolArrivals(roll, () => 80, 1)).toEqual(roll);
	});
});
