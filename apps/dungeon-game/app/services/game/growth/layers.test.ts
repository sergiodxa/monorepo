/**
 * Levels: every layer keeps its worth, a new level starts above almost any character of the last one,
 * weak foes stop teaching, and a playthrough from before levels plays exactly as it did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Attributes } from "../progress";

import { ATTRIBUTES, effectsOf as progressEffects, noAttributes } from "../progress";

import { effectsOf } from "./effects";
import {
	deepestAllowed,
	experienceShare,
	growthOfOldSave,
	layerWorth,
	learned,
	levelOf,
	masteryOf,
	newGrowth,
	worthOf,
	written,
} from "./layers";

/** The same score in every attribute. */
function every(score: number): Attributes {
	let attributes = noAttributes();
	for (let name of ATTRIBUTES) attributes[name] = score;
	return attributes;
}

/** The growth of a character who left each level behind with the same scores. */
function grown(...scores: number[]) {
	return { ...newGrowth(), layers: scores.map(every) };
}

describe("the first level", () => {
	test("gives exactly the numbers the scores alone gave before levels", () => {
		for (let score = 0; score <= 999; score++) {
			expect(effectsOf(growthOfOldSave(), every(score))).toMatchObject({
				stamina: 100 + score * 0.08,
				power: 1 + score / 600,
				cost: 1 - score / 2500,
				recovery: 1 + score / 1200,
				speed: 1 + score / 5000,
				roll: 1,
			});
		}
	});

	test("changes nothing else without skills", () => {
		let effects = effectsOf(newGrowth(), every(999));
		let plain = Object.keys(progressEffects(every(999)));
		let rest = Object.entries(effects).filter(([name]) => !plain.includes(name));
		let added = { parryStamina: 0, camp: 0, beltPotions: 0, echo: 0, voidStep: 0 };
		for (let [name, value] of rest) expect(value, name).toBe(name in added ? 0 : 1);
	});

	test("measures the scores as they are", () => {
		let scores = { strength: 1, endurance: 20, dexterity: 300, agility: 400, magic: 999 };
		expect(worthOf(newGrowth(), scores)).toEqual(scores);
		expect(masteryOf(newGrowth(), scores)).toEqual(scores);
	});
});

describe("layers", () => {
	test("each one is worth twice the one before, and the earlier ones keep theirs", () => {
		let base = worthOf(grown(500, 0), noAttributes()).strength;
		expect(worthOf(grown(600, 0), noAttributes()).strength - base).toBe(100);
		expect(worthOf(grown(500, 100), noAttributes()).strength - base).toBe(200);
		expect(worthOf(grown(500, 0), every(100)).strength - base).toBe(400);
		expect([1, 2, 3, 4].map(layerWorth)).toEqual([1, 2, 4, 8]);
	});

	test("a new level beats a perfect character of the last one, at once or soon after", () => {
		let power = (growth: ReturnType<typeof grown>, score: number) =>
			effectsOf(growth, every(score)).power;
		expect(power(grown(500), 0)).toBeGreaterThan(power(grown(), 999));
		for (let level = 2; level <= 10; level++) {
			let rushed = grown(...Array.from({ length: level }, () => 500));
			let perfect = grown(...Array.from({ length: level - 1 }, () => 999));
			expect(power(rushed, 200), `level ${level + 1}`).toBeGreaterThan(power(perfect, 999));
		}
	});

	test("a finished layer higher than needed is an advantage for good", () => {
		let early = effectsOf(grown(500, 500), every(300)).power;
		expect(effectsOf(grown(999, 500), every(300)).power).toBeGreaterThan(early);
	});

	test("every effect improves at each level and stays inside its limits", () => {
		let last = effectsOf(newGrowth(), every(999));
		for (let level = 2; level <= 20; level++) {
			let layers = Array.from({ length: level - 1 }, () => 999);
			let next = effectsOf(grown(...layers), every(999));
			expect(next.power).toBeGreaterThan(last.power);
			expect(next.stamina).toBeGreaterThan(last.stamina);
			expect(next.recovery).toBeGreaterThan(last.recovery);
			expect(next.speed).toBeGreaterThan(last.speed);
			expect(next.cost).toBeLessThan(last.cost);
			expect(next.stamina).toBeLessThan(400);
			expect(next.recovery).toBeLessThan(3.5);
			expect(next.speed).toBeLessThan(1.45);
			expect(next.cost).toBeGreaterThan(0.3);
			last = next;
		}
	});

	test("mastery goes on from the first level without a jump, by a similar amount each level", () => {
		let at = (...scores: number[]) => masteryOf(grown(...scores), noAttributes()).dexterity;
		let steps = [at(999), at(999, 999), at(999, 999, 999), at(999, 999, 999, 999)];
		expect(steps[0]).toBeGreaterThan(999);
		for (let i = 1; i < steps.length; i++) {
			expect(steps[i]! - steps[i - 1]!).toBeGreaterThan(600);
			expect(steps[i]! - steps[i - 1]!).toBeLessThan(1300);
		}
	});
});

describe("what a foe teaches", () => {
	test("is everything at the first level, on any floor", () => {
		for (let floor = 1; floor <= 40; floor++) expect(learned(newGrowth(), 4, { floor })).toBe(4);
	});

	test("fades on the floors above the character's own, down to nothing a level above", () => {
		expect(experienceShare(2, { floor: 16 })).toBe(1);
		expect(experienceShare(2, { floor: 8 })).toBeCloseTo(7 / 15);
		expect(experienceShare(2, { floor: 1 })).toBe(0);
		expect(experienceShare(3, { floor: 15 })).toBe(0);
	});

	test("is more from a strong foe or a boss of the same floor", () => {
		expect(experienceShare(2, { floor: 1, isStrong: true })).toBeCloseTo(1 / 3);
		expect(experienceShare(2, { floor: 14, isBoss: true })).toBe(1);
	});

	test("takes longer to learn at a higher level", () => {
		expect(learned(grown(500), 10, { floor: 20 })).toBe(8);
		expect(learned(grown(500, 500), 10, { floor: 35 })).toBeCloseTo(6.67, 1);
	});
});

test("each level opens fifteen floors, and the ones already reached stay open", () => {
	expect([1, 2, 5].map((level) => deepestAllowed(level))).toEqual([15, 30, 75]);
	expect(deepestAllowed(1, 9)).toBe(15);
	expect(deepestAllowed(1, 19)).toBe(19);
	expect(deepestAllowed(2, 19)).toBe(30);
});

test("the level is one more than the layers left behind", () => {
	expect(levelOf(newGrowth())).toBe(1);
	expect(levelOf(grown(500, 600))).toBe(3);
});

test("a prayer says which letters changed and which ones are close", () => {
	let before = { ...noAttributes(), strength: 80, agility: 100, magic: 950 };
	let after = { ...before, strength: 185, agility: 110, magic: 990 };
	expect(written(before, after)).toEqual([
		{ attribute: "strength", before: "I", after: "H", isNewLetter: true, isClose: true },
		{ attribute: "agility", before: "H", after: "H", isNewLetter: false, isClose: false },
		{ attribute: "magic", before: "S", after: "S", isNewLetter: false, isClose: false },
	]);
});
