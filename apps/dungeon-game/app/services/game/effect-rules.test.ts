/**
 * Checks what the effects of each piece of equipment go with, played with the buttons: every spell once for
 * each foe, a weapon's own hits, whoever strikes the character from up close, or every attack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../test/arena";

import type { Game } from "./engine";
import type { SpellId } from "./magic/spells";
import type { EffectId, Foe, Gear, Property } from "./types";

import { FOCUS } from "./balance";
import { createFoe } from "./foes/create";
import { plainArmor, plainFocus, plainShield } from "./gear";

/** The amounts of each effect of a piece. */
function having(amounts: Partial<Record<EffectId, number>>): { properties: Property[] } {
	let properties = Object.entries(amounts).map(([effect, amount]) => ({
		effect: effect as EffectId,
		amount,
	}));
	return { properties };
}

/** A ring with some effects. */
function ring(amounts: Partial<Record<EffectId, number>>): NonNullable<Gear["accessory"]> {
	return {
		id: "ring",
		type: "accessory",
		shape: "ring",
		rarity: "rare",
		level: 1,
		unique: null,
		...having(amounts),
	};
}

/** A foe in front of the character, which outlasts anything and has no armor. */
function target(x = 14, id = 1): Foe {
	let foe = sturdy(dummy(id, x));
	foe.armor = { protection: 0, condition: 0 };
	return foe;
}

/** Casts a spell once to the right, lets some seconds go by and answers what happened in them. */
function cast(game: Game, spell: SpellId, seconds: number): string[] {
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	hold(game, { spells: [true] }, 0.05);
	return hold(game, {}, seconds);
}

describe("what is made for spells", () => {
	test("gives its effects to every spell", () => {
		let foe = target(40);
		cast(
			arena({ right: { ...weapon("staff"), ...having({ poison: 4 }) } }, [foe]),
			"fireball",
			0.5,
		);
		expect(foe.poisoned).toBeGreaterThan(3);
	});

	test("gives them once to each foe a cast reaches, however many times it hurts it", () => {
		let foes = [target(26), target(34, 2)];
		let game = arena({ right: { ...weapon("staff"), ...having({ mana: 1.25 }) } }, foes);
		let given = 0;
		let restore = game.magic.restore.bind(game.magic);
		game.magic.restore = (amount) => {
			if (amount === 1.25) given++;
			restore(amount);
		};
		let hits = cast(game, "wall-of-flames", 3).filter((kind) => kind === "hit").length;
		let reached = foes.filter(({ life }) => life < 999).length;
		expect(reached).toBeGreaterThan(0);
		expect(hits).toBeGreaterThan(reached * 2);
		expect(given).toBe(reached);
	});

	test("gives half of them for one hand, so a scepter and a book add up to a staff", () => {
		let poisoned = (gear: Partial<Gear>) => {
			let foe = target(40);
			let game = arena(gear, [foe]);
			game.progress.magic.slots[0] = { spell: "fireball", level: 1, uses: 0 };
			hold(game, { spells: [true] }, 0.05);
			for (let step = 0; foe.poisoned === 0 && step < 60; step++) hold(game, {}, 0.01);
			return foe.poisoned;
		};
		let scepter = { ...weapon("scepter"), ...having({ poison: 4 }) };
		let book = { ...plainFocus("book", "wood", "book"), ...having({ poison: 4 }) };
		let staff = poisoned({ right: { ...weapon("staff"), ...having({ poison: 4 }) } });
		expect(poisoned({ right: scepter }) / staff).toBeCloseTo(FOCUS.effects, 1);
		expect(poisoned({ right: scepter, left: book }) / staff).toBeCloseTo(1, 1);
	});
});

describe("any other weapon", () => {
	test("gives its effects to its own hits, and none to a spell", () => {
		let blade = { ...weapon("short-sword"), ...having({ poison: 4 }) };
		let near = target();
		press(arena({ right: blade }, [near]), "right", 0.4);
		expect(near.poisoned).toBeGreaterThan(0);

		let far = target(40);
		cast(arena({ right: blade }, [far]), "fireball", 0.5);
		expect(far.life).toBeLessThan(999);
		expect(far.poisoned).toBe(0);
	});
});

describe("a ring or an amulet", () => {
	test("goes with every attack, with a weapon or a spell", () => {
		let accessory = ring({ poison: 4 });
		let near = target();
		press(arena({ right: weapon("short-sword"), accessory }, [near]), "right", 0.4);
		expect(near.poisoned).toBeGreaterThan(0);

		let far = target(40);
		cast(arena({ right: weapon("short-sword"), accessory }, [far]), "fireball", 0.5);
		expect(far.poisoned).toBeGreaterThan(0);
	});
});

describe("armor and shields", () => {
	/** The body armor and the shield, each with an effect. */
	const GUARDED = {
		body: { ...plainArmor("vest", "leather", "body"), ...having({ poison: 4, stamina: 5 }) },
		left: { ...plainShield("shield", "wood"), ...having({ slow: 0.5 }) },
	};

	test("add nothing to the hits of the character", () => {
		let foe = target();
		press(arena({ right: weapon("short-sword"), ...GUARDED }, [foe]), "right", 0.4);
		expect(foe.life).toBeLessThan(999);
		expect(foe).toMatchObject({ poisoned: 0, slowed: 0 });
	});

	test("answer whoever strikes from up close, however the blow ends", () => {
		for (let left of [false, true]) {
			let foe = sturdy(createFoe(1, "skeleton", { x: CENTER.x + 20, y: CENTER.y }));
			let game = arena({ right: weapon("short-sword"), ...GUARDED }, [foe]);
			game.alert();
			let landed: string[] = [];
			while (landed.length === 0 && game.hero.wounds === 0 && foe.poisoned === 0) {
				landed = hold(game, { left }, 0.05).filter((kind) => kind === "blocked");
			}
			expect(foe.poisoned, `with the shield up: ${left}`).toBeGreaterThan(0);
			expect(foe.slowed).toBeGreaterThan(0);
		}
	});

	test("do not reach who shoots from far away", () => {
		let foe = sturdy(createFoe(1, "archer", { x: CENTER.x + 90, y: CENTER.y }));
		let game = arena({ right: weapon("short-sword"), ...GUARDED }, [foe]);
		game.alert();
		let events: string[] = [];
		for (let time = 0; time < 6 && events.length === 0; time++) {
			events = hold(game, {}, 1).filter((kind) => kind === "stopped" || kind === "wounded");
		}
		expect(events.length).toBeGreaterThan(0);
		expect(foe).toMatchObject({ poisoned: 0, slowed: 0 });
	});
});
