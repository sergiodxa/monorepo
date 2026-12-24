/**
 * The effects a hit leaves, on their own: which last, which end, and how what a weapon does adds up
 * with what its properties give it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFoe } from "../floor";

import {
	AILMENTS,
	burn,
	effectsOfHit,
	leave,
	paceOf,
	poison,
	push,
	slow,
	stepAilments,
	stun,
} from "./effects";

/** A skeleton with nothing on it. */
function foe() {
	return createFoe(1, "skeleton", { x: 0, y: 0 });
}

describe("effects", () => {
	test("a stun leaves a foe open, and a shorter one never cuts it", () => {
		let stunned = foe();
		stun(stunned, 2);
		stun(stunned, 0.3);

		expect(stunned.action).toMatchObject({ kind: "stagger", length: 2 });
	});

	test("a push moves it along the hit, inside whatever opening it has", () => {
		let pushed = foe();
		stun(pushed, 2);
		push(pushed, { x: 0, y: 1 }, 200);

		expect(pushed.action).toMatchObject({ length: 2, push: { x: 0, y: 200 } });
	});

	test("slowness ends, and changes its pace until then", () => {
		let slowed = foe();
		slow(slowed, 1);
		expect(paceOf(slowed)).toBe(AILMENTS.slow);
		stepAilments(slowed, 1);

		expect(paceOf(slowed)).toBe(1);
	});

	test("poison takes life and stamina past the armor", () => {
		let poisoned = foe();
		poison(poisoned, 2);
		stepAilments(poisoned, 1);

		expect(poisoned.life).toBeCloseTo(1 - AILMENTS.poison.life);
		expect(poisoned.stamina).toBe(100 - AILMENTS.poison.stamina);
		expect(poisoned.armor.condition).toBe(1);
	});

	test("given again they last as long as the longest, up to a limit", () => {
		let burning = foe();
		burn(burning, 3);
		burn(burning, 1);
		expect(burning.burning).toBe(3);
		burn(burning, 999);

		expect(burning.burning).toBe(AILMENTS.most);
	});
});

test("a weapon's properties add to what its move does", () => {
	let effects = effectsOfHit({ stun: 0.4, pierce: 0.5 }, [
		{ effect: "stun", amount: 0.25 },
		{ effect: "pierce", amount: 0.9 },
		{ effect: "burn", amount: 1.5 },
		{ effect: "mana", amount: 9 },
	]);

	expect(effects).toEqual({ stun: 0.65, pierce: 1, burn: 1.5 });
});

test("a hit leaves only what lasts", () => {
	let struck = foe();
	leave(struck, { burn: 1, slow: 2, poison: 3, stun: 9 });

	expect(struck).toMatchObject({ burning: 1, slowed: 2, poisoned: 3, action: { kind: "idle" } });
});
