/**
 * Tests for hazard draws: a seed reproduces the same events, long runs match each profile's
 * yearly frequency, yearly maxima match the return-level table, and a kind with no frequency
 * never strikes, so the hazard system can rely on the draws being calibrated and stable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { HazardProfile } from "./hazards";

import {
	BUENOS_AIRES_HAZARDS,
	drawMonthHazards,
	MONTHS_PER_YEAR,
	returnLevel,
	yearlyRate,
} from "./hazards";

const MINUTES_IN_MONTH = 30 * 24 * 60;

const YEARS = 4_000;

/** The Buenos Aires profile of `kind`. */
function profileOf(kind: HazardProfile["kind"]): HazardProfile {
	let profile = BUENOS_AIRES_HAZARDS.find((candidate) => candidate.kind === kind);
	if (profile === undefined) throw new Error(`no ${kind} profile`);
	return profile;
}

/** Every event of `YEARS` simulated years, grouped by year. */
function simulate(seed: string) {
	let random = createRandom(seed);
	let years = [];
	for (let year = 0; year < YEARS; year++) {
		let events = [];
		for (let month = 0; month < MONTHS_PER_YEAR; month++) {
			events.push(...drawMonthHazards(BUENOS_AIRES_HAZARDS, month, random, MINUTES_IN_MONTH));
		}
		years.push(events);
	}
	return years;
}

/** The value below which `share` of `values` fall. */
function quantile(values: number[], share: number): number {
	let sorted = [...values].sort((a, b) => a - b);
	return sorted[Math.floor(share * (sorted.length - 1))]!;
}

const RUN = simulate("hazards");

describe("drawMonthHazards", () => {
	test("the same seed draws the same events", () => {
		let first = createRandom("repeat");
		let second = createRandom("repeat");
		for (let month = 0; month < MONTHS_PER_YEAR; month++) {
			expect(drawMonthHazards(BUENOS_AIRES_HAZARDS, month, first, MINUTES_IN_MONTH)).toEqual(
				drawMonthHazards(BUENOS_AIRES_HAZARDS, month, second, MINUTES_IN_MONTH),
			);
		}
	});

	test("events start inside the month, in order", () => {
		for (let events of RUN.slice(0, 200)) {
			let starts = events.map((event) => event.start);
			for (let start of starts) {
				expect(start).toBeGreaterThanOrEqual(0);
				expect(start).toBeLessThan(MINUTES_IN_MONTH * MONTHS_PER_YEAR);
			}
		}
		let random = createRandom("order");
		for (let month = 0; month < MONTHS_PER_YEAR; month++) {
			let events = drawMonthHazards(BUENOS_AIRES_HAZARDS, month, random, MINUTES_IN_MONTH);
			let starts = events.map((event) => event.start);
			expect(starts).toEqual([...starts].sort((a, b) => a - b));
		}
	});

	test.each(["storm", "surge", "heat-wave", "windstorm"] as const)(
		"%s strikes at its yearly rate",
		(kind) => {
			let count = RUN.flat().filter((event) => event.kind === kind).length;
			let rate = yearlyRate(profileOf(kind));
			expect(count / YEARS).toBeGreaterThan(rate * 0.95);
			expect(count / YEARS).toBeLessThan(rate * 1.05);
		},
	);

	test.each(["storm", "surge", "windstorm"] as const)(
		"%s's ten-year yearly maximum matches its return level",
		(kind) => {
			let maxima = RUN.map((events) =>
				Math.max(0, ...events.filter((e) => e.kind === kind).map((e) => e.magnitude)),
			);
			let expected = returnLevel(profileOf(kind), 10);
			let observed = quantile(maxima, 0.9);
			expect(Math.abs(observed - expected) / expected).toBeLessThan(0.05);
		},
	);

	test("a heat wave lasts a day per day of magnitude", () => {
		for (let event of RUN.flat().filter((e) => e.kind === "heat-wave")) {
			expect(event.duration).toBeCloseTo(event.magnitude * 24);
		}
	});

	test("a kind with no frequency never strikes", () => {
		expect(RUN.flat().some((event) => event.kind === "earthquake")).toBe(false);
	});
});

describe("returnLevel", () => {
	test("answers the table at its own return periods", () => {
		let storm = profileOf("storm");
		for (let level of storm.magnitudes) {
			expect(returnLevel(storm, level.years)).toBeCloseTo(level.value);
		}
	});

	test("extrapolates beyond the table along the last segment", () => {
		let surge = profileOf("surge");
		expect(returnLevel(surge, 1_000)).toBeGreaterThan(returnLevel(surge, 100));
	});
});
