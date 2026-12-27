/**
 * What the adventurers say in the dungeon fits in a bubble on an upright phone, with more than one line for
 * every moment, so nobody repeats themselves on a short trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { GUILDMATES } from "~/app/services/game/guildmates/cast";

import en from "./en";
import es from "./es";

/** The most letters of a line, which take two or three rows of a bubble. */
const LETTERS = 60;

/** The moments that bring up a line, in the order of the trip. */
const MOMENTS = [
	"joined",
	"style",
	"boss",
	"team-blow",
	"hero-hurt",
	"kneeling",
	"helped",
	"leaving",
];

describe.each([
	["en", en],
	["es", es],
])("in %s", (_, texts) => {
	test("everybody of the Guild has lines", () => {
		expect(Object.keys(texts)).toEqual(GUILDMATES);
	});

	test.each(Object.entries(texts))("%s speaks in every moment, briefly", (_id, moments) => {
		expect(Object.keys(moments)).toEqual(MOMENTS);
		for (let lines of Object.values(moments)) {
			let said: string[] = Object.values(lines);
			expect(said.length).toBeGreaterThanOrEqual(2);
			expect(new Set(said).size).toBe(said.length);
			for (let line of said) {
				expect(line.length, line).toBeLessThanOrEqual(LETTERS);
				expect(line).not.toMatch(/[{}]/);
			}
		}
	});
});
