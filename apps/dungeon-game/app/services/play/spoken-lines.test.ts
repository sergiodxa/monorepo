/**
 * Whoever speaks during a trip has as many lines as the rules say for each moment, says them in turn, and
 * keeps quiet in a moment that is not theirs. Every line fits in a bubble on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { COMPANION_IDS } from "~/app/services/game/companions/cast";
import { TRAVELERS } from "~/app/services/game/requests/tales";
import companionsEn from "~/resources/locales/companions/en";
import companionsEs from "~/resources/locales/companions/es";
import escortsEn from "~/resources/locales/requests/escorts/en";
import escortsEs from "~/resources/locales/requests/escorts/es";

import type { LineMoment } from "./spoken-lines";

import { LANGUAGES, translatorFor } from "./language";
import { COMPANION_LINES, ESCORT_LINES, FORERUNNER_LINES, lineOf } from "./spoken-lines";

/** The most letters of a line, which take two or three rows of a bubble. */
const LETTERS = 60;

/** How many lines there are for each moment of somebody's texts. */
function countsOf(moments: object): Record<string, number> {
	return Object.fromEntries(
		Object.entries(moments).map(([moment, said]) => [moment, Object.keys(said).length]),
	);
}

describe("the texts", () => {
	test.each([
		["en", companionsEn, escortsEn],
		["es", companionsEs, escortsEs],
	])("in %s have every line, and each fits", (_, companions, escorts) => {
		expect(Object.keys(companions)).toEqual([...COMPANION_IDS]);
		expect(Object.keys(escorts)).toEqual([...TRAVELERS]);
		let spoken = [
			...Object.entries(companions).map(
				([who, moments]) => [moments, who === "noa" ? FORERUNNER_LINES : COMPANION_LINES] as const,
			),
			...Object.values(escorts).map(({ lines }) => [lines, ESCORT_LINES] as const),
		];
		for (let [moments, counts] of spoken) {
			expect(countsOf(moments)).toEqual(counts);
			for (let lines of Object.values(moments)) {
				let said: string[] = Object.values(lines);
				expect(new Set(said).size).toBe(said.length);
				for (let line of said) {
					expect(line.length, line).toBeLessThanOrEqual(LETTERS);
					expect(line).not.toMatch(/[{}]/);
				}
			}
		}
	});
});

describe.each(LANGUAGES)("speaking in %s", (language) => {
	let t = translatorFor(language);
	let say = (
		who: "adventurer-1" | "noa" | "neighbor-3" | "neighbor-5",
		moment: LineMoment,
		turn = 0,
	) => lineOf(t, { who, moment, turn });

	test("goes through the lines of a moment before one comes back", () => {
		let turns = [0, 1, 2, 3].map((turn) => say("adventurer-1", "style", turn));
		expect(new Set(turns.slice(0, 3)).size).toBe(3);
		expect(turns[3]).toBe(turns[0]);
		expect(turns[0]).not.toMatch(/adventurer|\.style/);
	});

	test("is for those with something to say in that moment", () => {
		expect(say("neighbor-5", "dark")).toBeTruthy();
		expect(say("neighbor-5", "team-blow")).toBeNull();
		expect(say("adventurer-1", "dark")).toBeNull();
		expect(say("neighbor-3", "joined")).toBeNull();
		expect(say("noa", "door")).toBeTruthy();
		expect(say("adventurer-1", "door")).toBeNull();
	});
});
