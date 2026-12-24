/**
 * The scripted player as a test of the whole game: whoever plays, with any weapon, gets down, back and
 * ready for the next trip through nothing but the buttons, and the same seed plays the same life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Person, TripRecord } from "./traveler";

import { FIRST, FREELY, Traveler } from "./traveler";

/** Plays some trips from a new playthrough. */
function live(person: Person, seed: number, trips = 2): TripRecord[] {
	let traveler = new Traveler(person, seed);
	return Array.from({ length: trips }, (_, index) => traveler.trip(index === 0 ? FIRST : FREELY));
}

describe(Traveler, { timeout: 30_000 }, () => {
	test.each([
		{ skill: "careful", weapon: "long-sword", god: "tyr" },
		{ skill: "average", weapon: "hammer", god: "kagutsuchi" },
		{ skill: "average", weapon: "bow", god: "neith" },
		{ skill: "clumsy", weapon: "dagger", god: "neith" },
	] as const)("goes down and comes back as $skill with $weapon", (person) => {
		let trips = [7919, 15_838].flatMap((seed) => live(person, seed));
		expect(trips.flatMap(({ stuck }) => stuck ?? [])).toEqual([]);
		expect(trips.every(({ deepest }) => deepest >= 1)).toBe(true);
	});

	test("plays the same life with the same seed", () => {
		let person = { skill: "average", weapon: "spear", god: "tyr" } as const;
		expect(live(person, 7919)).toEqual(live(person, 7919));
	});
});
