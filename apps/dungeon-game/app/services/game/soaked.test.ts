/**
 * Checks what being soaked does to a foe, played with the buttons: which hits hurt it more, that fire goes
 * out and does not come back until it dries, and that a boss suffers it less.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { arena, dummy, hold, press, sturdy, weapon } from "../../test/arena";

import type { SpellId } from "./magic/spells";
import type { Foe, FoeSpecies, GodId } from "./types";

import { spreadFire } from "./magic/magic";
import { hurt } from "./strikes";
import { AILMENTS, burn, isSoaked, soak } from "./weapons/effects";

/** A foe the character has in front, which outlasts anything and has no armor. */
function target(species: FoeSpecies = "goblin", x = 40): Foe {
	let foe = sturdy(dummy(1, x, 0, species));
	foe.armor = { protection: 0, condition: 0 };
	return foe;
}

/** The life one cast of a spell takes from a foe, soaked or dry. */
function lostTo(spell: SpellId, isWet: boolean): number {
	let foe = target();
	let game = arena({ right: weapon("staff") }, [foe]);
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	if (isWet) soak(foe, 3);
	hold(game, { spells: [true] }, 0.05);
	hold(game, {}, 0.6);
	return 999 - foe.life;
}

/** The life a hit of lightning takes from a species, soaked or dry. */
function struck(species: FoeSpecies, isWet: boolean): number {
	let foe = dummy(1, 20, 0, species);
	foe.armor = { protection: 0, condition: 0 };
	let game = arena({}, [foe]);
	hold(game, {}, 0.05);
	if (isWet) soak(foe, 3);
	let before = foe.life;
	hurt(game, foe, { direction: { x: 1, y: 0 }, power: 0.2, damage: "earth" }, 0, { bite: 0.4 });
	let plain = before - foe.life;
	before = foe.life;
	hurt(game, foe, { direction: { x: 1, y: 0 }, power: 0.2, damage: "ice" }, 0, { bite: 0.4 });
	return (before - foe.life) / plain;
}

describe("a soaked foe", () => {
	test("takes more from lightning and ice, and the same from anything else", () => {
		for (let spell of ["spark", "shard"] as const)
			expect(lostTo(spell, true) / lostTo(spell, false)).toBeCloseTo(AILMENTS.soak.common);
		for (let spell of ["fireball", "gust", "rock"] as const)
			expect(lostTo(spell, true)).toBeCloseTo(lostTo(spell, false));
	});

	test("stops burning, and does not catch fire again until it dries", () => {
		let foe = target();
		let game = arena({}, [foe]);
		burn(foe, 5);
		soak(foe, 1);
		expect(foe.burning).toBe(0);
		burn(foe, 5);
		expect(foe.burning).toBe(0);

		hold(game, {}, 1.1);
		expect(isSoaked(foe)).toBe(false);
		burn(foe, 5);
		expect(foe.burning).toBe(5);
	});

	test("does not take the fire of another one with the blessing of Kagutsuchi", () => {
		let foes = [target(), target("goblin", 45)];
		let game = arena({}, foes);
		burn(foes[0]!, 5);
		soak(foes[1]!, 5);
		spreadFire(game);
		expect(foes[1]!.burning).toBe(0);
	});

	test("does not catch it from a charged sword either", () => {
		let burned = [false, true].map((isWet) => {
			let foe = target("goblin", 16);
			let game = arena({ right: weapon("long-sword") }, [foe]);
			game.progress.god = "kagutsuchi" satisfies GodId;
			if (isWet) soak(foe, 8);
			hold(game, { right: true }, 1.5);
			hold(game, {}, 0.3);
			return foe.burning > 0;
		});
		expect(burned).toEqual([true, false]);
	});

	test("stays wet through plain hits", () => {
		let foe = target("goblin", 16);
		let game = arena({ right: weapon("long-sword") }, [foe]);
		soak(foe, 4);
		expect(press(game, "right", 0.4)).toContain("hit");
		expect(isSoaked(foe)).toBe(true);
	});
});

test("a boss with a life bar suffers the water less than the rest", () => {
	expect(struck("arachne", true) / struck("arachne", false)).toBeCloseTo(AILMENTS.soak.boss);
	expect(AILMENTS.soak.boss).toBeLessThan(AILMENTS.soak.common);
});
