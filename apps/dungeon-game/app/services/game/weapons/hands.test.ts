/**
 * What the hands defend with, how a combo is kept alive, how armor changes a dodge, and what the
 * character remembers of a button pressed too early.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Gear } from "../types";

import { arena, CENTER, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { COMBO, DODGE, FIXED_STEP, OFF_HAND_PARRY, WEAPONS } from "../balance";
import { createFoe } from "../foes/create";
import { isAwake } from "../foes/state";
import { plainArmor, plainShield } from "../gear";

import { MOVES } from "./moves";
import { noiseOf } from "./noise";

/** An attack that comes from the right, where the character of an arena looks. */
const HIT = { power: 1.2, direction: { x: -1, y: 0 } };

/** Two heavy pieces, which make the character heavy. */
const HEAVY: Partial<Gear> = {
	body: plainArmor("body", "iron", "body"),
	head: plainArmor("head", "iron", "head"),
};

describe("a short weapon in the off hand", () => {
	let gear = () => ({ main: weapon("long-sword"), off: weapon("dagger", "off") });

	test("parries a hit that comes just as it strikes", () => {
		let game = arena(gear());
		hold(game, { block: true }, OFF_HAND_PARRY / 2);

		expect(game.strikeHero(HIT)).toBe("parried");
	});

	test("held up, or too late, it stops nothing", () => {
		let game = arena(gear());
		hold(game, { block: true }, OFF_HAND_PARRY + 0.05);

		expect(["stopped", "wounded"]).toContain(game.strikeHero(HIT));
	});

	test("parries nothing from behind", () => {
		let game = arena(gear());
		hold(game, { block: true }, 0.03);

		expect(["stopped", "wounded"]).toContain(
			game.strikeHero({ ...HIT, direction: { x: 1, y: 0 } }),
		);
	});
});

describe("the cestus", () => {
	test("guards against a light hit and wears, without ever returning it", () => {
		let main = weapon("cestus");
		let game = arena({ main });
		hold(game, { block: true }, 0.6);
		expect(game.hero.guard).not.toBeNull();

		expect(game.strikeHero(HIT)).toBe("blocked");
		expect(main.condition).toBeLessThan(1);
	});

	test("lets a strong hit through", () => {
		let game = arena({ main: weapon("cestus") });
		hold(game, { block: true }, 0.6);
		let power = WEAPONS.cestus.guards + 0.1;

		expect(["stopped", "wounded"]).toContain(game.strikeHero({ ...HIT, power }));
	});
});

describe("a combo", () => {
	test("carries from one foe to the next and makes each hit stronger", () => {
		let [first, second] = [sturdy(dummy(1, 18)), sturdy(dummy(2, 18, 60))];
		let game = arena({ main: weapon("long-sword") }, [first, second]);
		press(game, "attack", 0.3);
		expect(game.hero.combo.hits).toBe(1);
		Object.assign(game.hero, { x: CENTER.x, y: CENTER.y + 60 });
		press(game, "attack", 0.3);

		expect(game.hero.combo.hits).toBe(2);
		expect(second.armor.condition).toBeLessThan(first.armor.condition);
	});

	test("a dodge gives it time to go on", () => {
		let game = arena({});
		game.hero.combo = { hits: 3, time: 0.1 };
		press(game, "dodge", 0.5);

		expect(game.hero.combo.hits).toBe(3);
	});

	test("so does a well-timed block", () => {
		let game = arena({ off: plainShield("shield", "wood") });
		game.hero.combo = { hits: 3, time: 0.1 };
		hold(game, { block: true }, 0.03);
		expect(game.strikeHero(HIT)).toBe("parried");

		expect(game.hero.combo).toEqual({ hits: 3, time: COMBO.window });
	});

	test("ends after a pause, and when the character is hit", () => {
		let game = arena({});
		game.hero.combo = { hits: 3, time: COMBO.window };
		hold(game, {}, COMBO.window + 0.1);
		expect(game.hero.combo.hits).toBe(0);

		game.hero.combo = { hits: 3, time: COMBO.window };
		game.strikeHero({ ...HIT, power: 9 });
		expect(game.hero.combo.hits).toBe(0);
	});
});

describe("a surprise", () => {
	/** Charges out of a foe's hearing, walks up to it from behind, and lets go once in reach. */
	let sneak = (kind: "dagger" | "spear", run = false) => {
		let foe = createFoe(1, "skeleton", { x: CENTER.x + 90, y: CENTER.y });
		foe.facing = "right";
		let game = arena({ main: weapon(kind) }, [foe]);
		let { hold: full, reach } = MOVES[kind].charged;
		for (let step = 0; step < 400 && foe.life > 0 && !isAwake(foe); step++) {
			let { action, x } = game.hero;
			let isReady = action.kind === "charge" && action.time >= full && foe.x - x < reach;
			hold(game, { move: { x: 1, y: 0 }, run, attack: !run && !isReady }, FIXED_STEP);
		}
		return foe;
	};

	test.each(["dagger", "spear"] as const)("from behind with a %s ends a foe at once", (kind) => {
		expect(sneak(kind).life).toBeLessThanOrEqual(0);
	});

	test("fails for whoever runs up to the foe", () => {
		expect(isAwake(sneak("dagger", true))).toBe(true);
	});
});

describe("heavy armor", () => {
	test("makes a short step of the roll, dearer in stamina", () => {
		let light = arena({});
		let heavy = arena(HEAVY);
		for (let game of [light, heavy]) press(game, "dodge", DODGE.time);

		expect(heavy.hero.x - CENTER.x).toBeLessThan((light.hero.x - CENTER.x) * 0.6);
		expect(heavy.hero.stamina).toBeLessThan(light.hero.stamina);
	});

	test("is heard from further away, walking and running", () => {
		let heard = (gear: Partial<Gear>, run: boolean) => {
			let game = arena(gear);
			hold(game, { move: { x: 1, y: 0 }, run }, 0.1);
			return noiseOf(game);
		};

		expect(heard(HEAVY, false)).toBeGreaterThan(heard({}, false));
		expect(heard(HEAVY, true)).toBeGreaterThan(heard({}, true));
		expect(heard({}, true)).toBeGreaterThan(heard(HEAVY, false));
	});

	test("is heard from half as far with Tarnhelm on", () => {
		let game = arena(HEAVY);
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.1);
		let plain = noiseOf(game);
		game.progress.gear.main!.unique = "tarnhelm";

		expect(noiseOf(game)).toBe(plain / 2);
	});
});

describe("a potion", () => {
	test.each(["long-sword", "hammer", "dagger"] as const)(
		"pressed as a hit of the %s begins is drunk when it ends",
		(kind) => {
			let game = arena({ main: weapon(kind) });
			game.hero.wounds = 1;
			press(game, "attack");
			expect(game.hero.action.kind).toBe("swing");
			press(game, "item", 2.6);

			expect(game.hero.wounds).toBe(0);
			expect(game.hero.potions).toBe(1);
		},
	);

	test("keeps its place while the attack is pressed again", () => {
		let game = arena({ main: weapon("long-sword") });
		game.hero.wounds = 1;
		press(game, "attack");
		press(game, "item");
		press(game, "attack");
		hold(game, {}, 0.3);

		expect(game.hero.action.kind).toBe("drink");
	});

	test("without a wound, leaves the chain alone", () => {
		let game = arena({ main: weapon("long-sword") });
		press(game, "attack");
		press(game, "item");
		press(game, "attack", 0.15);

		expect(game.hero.action).toMatchObject({ kind: "swing", step: 1 });
	});
});

describe("walking with magic in the hands", () => {
	/** How far a character gets to the right in a moment, running if it can. */
	let run = (game: ReturnType<typeof arena>, aim?: { x: number; y: number }) => {
		hold(game, { move: { x: 1, y: 0 }, run: true, spells: [true], ...(aim && { aim }) }, 0.3);
		return game.hero.x - CENTER.x;
	};
	/** A character in the middle of a long chant. */
	let chanting = () => {
		let game = arena({ main: weapon("long-sword") });
		game.progress.magic.slots[0] = { spell: "meteor", level: 1, uses: 0 };
		game.magic.chant = { slot: 0, spell: "meteor", time: 0, length: 9 };
		return game;
	};

	test("a chant holds a runner to a slow walk", () => {
		let free = run(arena({ main: weapon("long-sword") }));
		let slowed = run(chanting());

		expect(slowed).toBeGreaterThan(0);
		expect(slowed).toBeLessThan(free / 2);
	});

	test("a chant looks where the stick aims while the feet go elsewhere", () => {
		let game = chanting();
		run(game, { x: 0, y: -1 });

		expect(game.hero.facing).toBe("up");
	});
});
