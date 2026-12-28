/**
 * Neither hand is better than the other: every weapon and every shield does the same in the right hand
 * and in the left one, and a whole fight ends the same with the hands and the buttons swapped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Style } from "../../../test/fighter";
import type { Controls, Gear, Hand } from "../types";

import { arena, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { fight } from "../../../test/fighter";
import { FIXED_STEP, PAIR, PAIR_PARRY } from "../balance";
import { NO_CONTROLS } from "../engine";
import { createFoe } from "../floor";
import { otherHand, plainShield, startingGear } from "../gear";
import { HANDS, powerOf } from "../items";

import { blowOf, guardHand, hasPair, heldIn, powerWith } from "./hands";

/** The weapons for one hand. */
const ONE_HANDED = ["long-sword", "short-sword", "dagger", "spear", "trident"] as const;

/** An attack that comes from the right, where the character of an arena looks. */
const HIT = { power: 1.2, direction: { x: -1, y: 0 } };

/** What the two hands hold, as the right one and the left one or the other way around. */
function holding(own: Gear[Hand], other: Gear[Hand], hand: Hand): Gear {
	return { ...startingGear(), [hand]: own, [otherHand(hand)]: other };
}

/** The button of a hand, held down. */
function button(hand: Hand): Partial<Controls> {
	return { [hand]: true };
}

/**
 * The power of every hit begun in some seconds of pressing, one hand after the other from the one told
 * when both have a weapon. The stamina is that of one full bar for each two seconds, enough for a fight.
 */
function damageOf(gear: Gear, first: Hand = "right"): number {
	let damages = [2, 3, 4, 5, 7].map((pace) => {
		let game = arena(gear);
		let [total, hand, last] = [0, first, game.hero.action];
		for (let step = 0; step < 10 / FIXED_STEP; step++) {
			if (step % 120 === 0) game.hero.stamina = 100;
			game.step({ ...NO_CONTROLS, ...(step % pace === 0 ? button(hand) : {}) });
			let { action } = game.hero;
			if (action.kind !== "swing" || action === last) continue;
			last = action;
			total += powerWith(game, hand, blowOf(action)!.power);
			if (hasPair(gear)) hand = otherHand(hand);
		}
		return total;
	});
	return Math.max(...damages);
}

/** The same thing done with each hand, for comparing. */
function each<T>(act: (hand: Hand) => T): [T, T] {
	return [act("right"), act("left")];
}

describe.each(ONE_HANDED)("a %s", (kind) => {
	test.each([
		["alone", (): Gear[Hand] => null],
		["beside a shield", (): Gear[Hand] => plainShield("shield", "wood")],
		["beside a dagger", (): Gear[Hand] => weapon("dagger", "other")],
	] as const)("gives the same three hits from either hand %s", (_, beside) => {
		let [right, left] = each((hand) => {
			let foe = sturdy(dummy(1, 17));
			let gear = holding(weapon(kind, "own"), beside(), hand);
			let game = arena(gear, [foe]);
			for (let i = 0; i < 3; i++) press(game, hand, 0.45);
			let { chain, combo, stamina } = game.hero;
			return {
				combo,
				stamina,
				chain: [chain[hand], chain[otherHand(hand)]],
				life: foe.life,
				armor: foe.armor.condition,
				worn: gear[hand]!.condition,
				other: gear[otherHand(hand)]?.condition,
			};
		});

		expect(left).toEqual(right);
		expect(right.combo.hits).toBeGreaterThan(0);
		expect(right.worn).toBeLessThan(1);
	});

	test("charges its strong attack from either hand", () => {
		let [right, left] = each((hand) => {
			let foe = sturdy(dummy(1, 17));
			let game = arena(holding(weapon(kind, "own"), null, hand), [foe]);
			hold(game, button(hand), 1.6);
			let { kind: action } = game.hero.action;
			let events = hold(game, {}, 0.5);
			return { action, events, life: foe.life };
		});

		expect(right.action).toBe("charge");
		expect(left).toEqual(right);
	});

	test("in the left hand is quick, as in the right one", () => {
		let [right, left] = each((hand) => {
			let game = arena(holding(weapon(kind, "own"), null, hand));
			press(game, hand);
			let { action } = game.hero;
			return action.kind === "swing" ? { blow: blowOf(action), isHeavy: action.isHeavy } : null;
		});

		expect(right).toMatchObject({ isHeavy: false });
		expect(left).toEqual(right);
	});
});

describe("a shield", () => {
	test("guards, parries and wears in either hand, with the button of that hand", () => {
		let [right, left] = each((hand) => {
			let shield = plainShield("shield", "wood");
			let gear = holding(shield, weapon("long-sword"), hand);
			let early = arena(gear);
			hold(early, button(hand), 0.03);
			let parried = early.strikeHero(HIT);
			let late = arena(gear);
			hold(late, button(hand), 0.6);
			let blocked = late.strikeHero(HIT);
			return { guard: guardHand(gear) === hand, parried, blocked, condition: shield.condition };
		});

		expect(right).toMatchObject({ guard: true, parried: "parried", blocked: "blocked" });
		expect(right.condition).toBeLessThan(1);
		expect(left).toEqual(right);
	});

	test("once broken is raised by neither hand", () => {
		for (let hand of HANDS) {
			let shield = { ...plainShield("shield", "wood"), condition: 0 };
			let game = arena(holding(shield, weapon("long-sword"), hand));
			hold(game, button(hand), 0.3);

			expect(game.hero.guard).toBeNull();
			expect(game.hero.action.kind).toBe("free");
		}
	});

	test("alone leaves a quick fist in the other hand", () => {
		let [right, left] = each((hand) => {
			let foe = sturdy(dummy(1, 15));
			let gear = holding(null, plainShield("shield", "wood"), hand);
			let game = arena(gear, [foe]);
			press(game, hand);
			let { action } = game.hero;
			let isHeavy = action.kind === "swing" ? action.isHeavy : null;
			hold(game, {}, 0.3);
			return {
				held: heldIn(gear, hand)?.weapon,
				isHeavy,
				armor: foe.armor.condition,
				shield: gear[otherHand(hand)]!.condition,
			};
		});

		expect(right).toMatchObject({ held: "fists", isHeavy: false, shield: 1 });
		expect(right.armor).toBeLessThan(1);
		expect(left).toEqual(right);
	});
});

describe("two weapons", () => {
	test("a short one parries as it strikes from either hand, and a long one does not", () => {
		let [right, left] = each((hand) => {
			let gear = () => holding(weapon("dagger", "own"), weapon("long-sword", "other"), hand);
			let short = arena(gear());
			hold(short, button(hand), PAIR_PARRY / 2);
			let long = arena(gear());
			hold(long, button(otherHand(hand)), PAIR_PARRY / 2);
			return [short.strikeHero(HIT), long.strikeHero(HIT)];
		});

		expect(right[0]).toBe("parried");
		expect(right[1]).not.toBe("parried");
		expect(left).toEqual(right);
	});

	test.each([
		["dagger", "dagger"],
		["short-sword", "short-sword"],
		["long-sword", "dagger"],
		["spear", "short-sword"],
	] as const)(
		"%s and %s do more damage than the first alone in the same time, swapped or not",
		(own, other) => {
			let alone = damageOf(holding(weapon(own, "own"), null, "right"));
			let [right, left] = each((hand) =>
				damageOf(holding(weapon(own, "own"), weapon(other, "other"), hand), hand),
			);

			expect(right).toBeGreaterThan(alone * 1.1);
			expect(left).toBe(right);
		},
	);

	test("each hit is weaker than the same one with the other hand free, by the same share", () => {
		let hit = (gear: Gear, hand: Hand) => powerWith(arena(gear), hand, 1);
		let pair = holding(weapon("dagger", "own"), weapon("dagger", "other"), "right");

		for (let hand of HANDS) {
			let alone = holding(weapon("dagger", "own"), null, hand);
			let shielded = holding(weapon("dagger", "own"), plainShield("shield", "wood"), hand);
			expect(hit(shielded, hand)).toBe(hit(alone, hand));
			expect(hit(pair, hand)).toBeCloseTo(hit(alone, hand) * PAIR.power);
		}
	});

	test("the cestus keep all of their power", () => {
		let game = arena({ right: weapon("cestus"), left: null });

		expect(powerWith(game, "right", 1)).toBe(powerWith(game, "left", 1));
		expect(powerWith(game, "right", 1)).toBeCloseTo(game.effects.power * powerOf(weapon("cestus")));
	});

	test("two of the same hit as hard as each other", () => {
		let [right, left] = each((hand) => {
			let foe = sturdy(dummy(1, 17));
			let game = arena({ right: weapon("dagger"), left: weapon("dagger", "left") }, [foe]);
			press(game, hand, 0.3);
			return foe.armor.condition;
		});

		expect(right).toBeLessThan(1);
		expect(left).toBe(right);
	});

	test("training one of them makes the character as strong whichever hand it is in", () => {
		let [right, left] = each((hand) => {
			let foe = sturdy(dummy(1, 17));
			let game = arena(holding(weapon("dagger", "own"), weapon("long-sword", "other"), hand), [
				foe,
			]);
			game.progress.attributes.dexterity = 400;
			press(game, hand, 0.3);
			return { power: game.effects.power, armor: foe.armor.condition };
		});

		expect(left).toEqual(right);
	});
});

test.each([
	[
		"a sword and a shield",
		() => weapon("long-sword", "own"),
		(): Gear[Hand] => plainShield("s", "wood"),
	],
	["a dagger alone", () => weapon("dagger", "own"), (): Gear[Hand] => null],
	[
		"a spear and a shield",
		() => weapon("spear", "own"),
		(): Gear[Hand] => plainShield("s", "wood"),
	],
] as const)("a whole fight with %s ends the same with the hands swapped", (_, own, other) => {
	let foes = () => [130, 180, 230].map((x, id) => createFoe(id, "skeleton", { x, y: 90 }));
	for (let seed of [1, 2, 3, 4]) {
		let [right, left] = HANDS.map((hand) =>
			fight(holding(own(), other(), hand), foes(), hand satisfies Style, seed),
		);

		expect(left).toEqual(right);
	}
});
