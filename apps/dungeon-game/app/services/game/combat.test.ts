/**
 * The order a hit resolves in: a roll avoids it, a shield in front stops it for stamina, armor stops
 * what it can while it lasts, and anything else is a wound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Defense, Hit } from "./combat";

import { facingOf, inArc, resolveHit } from "./combat";

const DEFENSE: Defense = {
	dodging: false,
	guard: null,
	stamina: 100,
	cost: 1,
	armor: { protection: 3, condition: 1 },
};

/** A hit that travels down, at a target facing up toward it. */
const HIT: Hit = { power: 1.5, direction: { x: 0, y: 1 } };

describe("resolveHit", () => {
	test("a roll avoids it without spending anything", () => {
		let outcome = resolveHit({ ...DEFENSE, dodging: true }, { ...HIT, power: 99 });

		expect(outcome).toMatchObject({ result: "dodged", stamina: 100, armor: 1 });
	});

	test("a raised shield stops it from the front and spends stamina", () => {
		let guard = { facing: "up", time: 1, condition: 1 } as const;
		let outcome = resolveHit({ ...DEFENSE, guard }, HIT);

		expect(outcome.result).toBe("blocked");
		expect(outcome.stamina).toBeLessThan(100);
		expect(outcome.shield).toBeLessThan(1);
		expect(outcome.armor).toBe(1);
	});

	test("a shield covers nothing from behind", () => {
		let guard = { facing: "down", time: 1, condition: 1 } as const;

		expect(resolveHit({ ...DEFENSE, guard }, HIT).result).toBe("stopped");
	});

	test("a shield raised at the last moment returns it for free", () => {
		let guard = { facing: "up", time: 0.05, condition: 1 } as const;

		expect(resolveHit({ ...DEFENSE, guard }, HIT)).toMatchObject({
			result: "parried",
			stamina: 100,
		});
	});

	test("without the stamina to hold it, the guard breaks and the hit goes on", () => {
		let guard = { facing: "up", time: 1, condition: 1 } as const;
		let outcome = resolveHit({ ...DEFENSE, guard, stamina: 5 }, HIT);

		expect(outcome).toMatchObject({ result: "stopped", broken: true, stamina: 0 });
	});

	test("armor stops a few hits, wears down, and then lets them through", () => {
		let armor = { ...DEFENSE.armor };
		let results: string[] = [];
		for (let i = 0; i < 4; i++) {
			let outcome = resolveHit({ ...DEFENSE, armor }, HIT);
			armor.condition = outcome.armor;
			results.push(outcome.result);
		}

		expect(results).toEqual(["stopped", "stopped", "stopped", "wounded"]);
	});

	test("armor never stops an attack nobody saw coming", () => {
		expect(resolveHit(DEFENSE, { ...HIT, surprise: true }).result).toBe("wounded");
	});
});

describe("inArc", () => {
	let blade = { facing: "right", reach: 24, arc: 1.15 } as const;

	test("reaches what is in front and not what is behind or too far", () => {
		let hero = { x: 0, y: 0 };

		expect(inArc(hero, { x: 20, y: 5 }, blade)).toBe(true);
		expect(inArc(hero, { x: -20, y: 0 }, blade)).toBe(false);
		expect(inArc(hero, { x: 40, y: 0 }, blade)).toBe(false);
	});

	test("a full turn reaches all around", () => {
		expect(inArc({ x: 0, y: 0 }, { x: -20, y: 0 }, { ...blade, arc: Math.PI })).toBe(true);
	});
});

test("facingOf picks the closest side", () => {
	expect(facingOf({ x: 0.2, y: -0.9 })).toBe("up");
	expect(facingOf({ x: -0.9, y: 0.2 })).toBe("left");
});
