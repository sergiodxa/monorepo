/**
 * Attributes show as letters, grow only when applied, and grow more slowly the higher they are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { applyExperience, effectsOf, letterFor, noAttributes } from "./progress";

describe("letterFor", () => {
	test.each([
		[0, "I"],
		[99, "I"],
		[100, "H"],
		[500, "D"],
		[899, "A"],
		[999, "S"],
	])("%i reads as %s", (score, letter) => {
		expect(letterFor(score)).toBe(letter);
	});
});

describe("applyExperience", () => {
	test("raises only what was trained", () => {
		let next = applyExperience(noAttributes(), { ...noAttributes(), strength: 40 });

		expect(next).toEqual({ ...noAttributes(), strength: 40 });
	});

	test("a high score grows less from the same work and stops at the limit", () => {
		let trained = { ...noAttributes(), agility: 100 };
		let high = applyExperience({ ...noAttributes(), agility: 800 }, trained);

		expect(high.agility).toBe(820);
		expect(applyExperience(high, { ...trained, agility: 1e6 }).agility).toBe(999);
	});
});

test("a new character changes nothing in a fight", () => {
	expect(effectsOf(noAttributes())).toEqual({
		stamina: 100,
		power: 1,
		cost: 1,
		recovery: 1,
		speed: 1,
		roll: 1,
		rollCost: 1,
	});
});
