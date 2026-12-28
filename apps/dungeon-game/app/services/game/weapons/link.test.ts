/**
 * The link after a finisher, played through the buttons: in time, too early, pressed over and over, and
 * with nothing to pay for it, for every way of holding weapons and for the spells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { SpellId } from "../magic/spells";
import type { Controls, Gear, WeaponKind } from "../types";

import { arena, dummy, hold, press, sturdy, weapon } from "../../../test/arena";
import { FIXED_STEP, LINK } from "../balance";
import { plainShield } from "../gear";
import { SPELLBOOK } from "../magic/spells";

import { isShooting, MOVES, SHOTS } from "./moves";

/** The weapons for one hand. */
const ONE_HANDED = ["dagger", "short-sword", "long-sword", "spear", "trident"] as const;

/** The weapons that strike with both hands. */
const TWO_HANDED = ["heavy-sword", "hammer", "cestus", "staff"] as const;

/** Presses the finisher of a weapon, as the player who has just played the rest of its chain. */
function finish(game: Game, kind: WeaponKind, button: "right" | "left" = "right"): void {
	let step = (isShooting(kind) ? SHOTS[kind].chain : MOVES[kind].chain).length - 1;
	game.hero.chain = { right: 0, left: 0, time: 9, [button]: step };
	hold(game, { [button]: true }, FIXED_STEP);
	hold(game, {}, FIXED_STEP);
}

/** Lets time go by until the weapon flashes, answering whether it did before the character was at rest for long. */
function awaitFlash(game: Game, controls: Partial<Controls> = {}): boolean {
	for (let step = 0; step < 90; step++) {
		if (hold(game, controls, FIXED_STEP).includes("flash")) return true;
	}
	return false;
}

/** A character at the flash of a finisher. */
function atFlash(kind: WeaponKind, gear: Partial<Gear> = {}): Game {
	let game = arena({ right: weapon(kind), ...gear });
	finish(game, kind);
	expect(awaitFlash(game)).toBe(true);
	return game;
}

/** A character at the flash of a long sword's finisher, with a spell on the first button. */
function mage(spell: SpellId): Game {
	let game = arena({ right: weapon("long-sword") }, [sturdy(dummy(1, 60))]);
	game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
	finish(game, "long-sword");
	expect(awaitFlash(game)).toBe(true);
	game.takeSpellEvents();
	return game;
}

/** The kinds of the spell events since the last time. */
function heard(game: Game): string[] {
	return game.takeSpellEvents().map(({ kind }) => kind);
}

describe("the flash", () => {
	test.each([...ONE_HANDED, ...TWO_HANDED])("comes as the cut of a %s's finisher ends", (kind) => {
		let game = atFlash(kind);
		let { edge, time } = MOVES[kind].chain.at(-1)!;
		let { action } = game.hero;

		expect(action.kind === "swing" ? action.time : 0).toBeCloseTo(edge.to * time, 1);
		expect(game.hero.link?.hand).toBe("right");
	});

	test("only follows the last hit of a chain", () => {
		let game = arena({ right: weapon("long-sword") });
		press(game, "right");

		expect(awaitFlash(game)).toBe(false);
	});

	test("goes out by itself", () => {
		let game = atFlash("long-sword");
		hold(game, {}, LINK.window + FIXED_STEP);

		expect(game.hero.link).toBeNull();
	});

	test("goes out with a roll", () => {
		let game = atFlash("long-sword");
		press(game, "dodge", 0.1);

		expect(game.hero.link).toBeNull();
	});
});

describe("a link in time", () => {
	test.each(ONE_HANDED)("lets the charged attack of a %s go without holding", (kind) => {
		let game = atFlash(kind);
		game.hero.stamina = 100;

		expect(hold(game, { right: true }, FIXED_STEP)).toEqual(["spin", "linked"]);
		expect(game.hero.action).toMatchObject({ kind: "spin", weapon: kind });
		expect(game.hero.stamina).toBeCloseTo(100 - MOVES[kind].charged.cost * game.effects.cost);
	});

	test.each(TWO_HANDED)("begins the heavy hit of a %s where it starts to cut", (kind) => {
		let game = atFlash(kind);
		game.hero.stamina = 100;
		let { cost, edge, time } = MOVES[kind].heavy![0]!;

		expect(hold(game, { left: true }, FIXED_STEP)).toEqual(["swing", "linked"]);
		let { action } = game.hero;
		expect(action).toMatchObject({ kind: "swing", isHeavy: true, step: 0 });
		expect(action.kind === "swing" ? action.time : 0).toBeGreaterThanOrEqual(edge.from * time);
		expect(game.hero.stamina).toBeCloseTo(100 - cost * game.effects.cost);
	});

	test("shoots a whole heavy arrow with a tap", () => {
		let game = atFlash("bow");
		game.arrows = [];

		expect(press(game, "left", 0.05)).toEqual(["drawn", "linked", "loosed"]);
		expect(game.arrows[0]!.power).toBeCloseTo(SHOTS.bow.heavy[0]!.power.full);
	});

	test("still works once the finisher is over, until the flash goes out", () => {
		let game = atFlash("long-sword");
		hold(game, {}, LINK.window - 0.05);
		expect(game.hero.action.kind).toBe("free");

		expect(press(game, "right")).toContain("linked");
	});

	test("goes to where the player points", () => {
		let game = atFlash("long-sword");
		hold(game, { right: true, move: { x: 0, y: 1 } }, FIXED_STEP);

		expect(game.hero.facing).toBe("down");
	});

	test.each(["right", "left"] as const)("takes either hand of a pair, here the %s", (hand) => {
		let game = atFlash("short-sword", { left: weapon("dagger", "left") });

		expect(press(game, hand)).toContain("linked");
		expect(game.hero.action).toMatchObject({ kind: "spin", hand });
	});

	test("follows a finisher of the left hand", () => {
		let game = arena({ right: null, left: weapon("dagger", "left") });
		finish(game, "dagger", "left");
		awaitFlash(game);

		expect(press(game, "left")).toContain("linked");
	});

	test("leaves the quick button of a large weapon as it is", () => {
		let game = atFlash("hammer");
		let events = press(game, "right");

		expect(events).not.toContain("linked");
		expect(game.hero.action).toMatchObject({ kind: "swing", step: 1 });
		expect(game.hero.link).toBeNull();
	});
});

describe("a link too early", () => {
	test("leaves the finisher without a flash, and the press waits as any other", () => {
		let game = arena({ right: weapon("long-sword") });
		finish(game, "long-sword");
		hold(game, {}, 0.18);
		let events = press(game, "right", 0.15);

		expect(events).not.toContain("flash");
		expect(events).not.toContain("linked");
		expect(game.hero.action).toMatchObject({ kind: "swing", step: 0 });
	});

	test("counts a spell too", () => {
		let game = arena({ right: weapon("long-sword") });
		finish(game, "long-sword");
		hold(game, { spells: [true] }, FIXED_STEP);

		expect(awaitFlash(game)).toBe(false);
	});

	test("lets the other hand of a pair strike early, as always", () => {
		let game = arena({ right: weapon("short-sword"), left: weapon("dagger", "left") });
		finish(game, "short-sword");
		hold(game, {}, 0.1);
		let events = press(game, "left", 0.1);

		expect(events).toEqual(["swing"]);
		expect(game.hero.action).toMatchObject({ kind: "swing", hand: "left" });
	});

	test("is forgotten by the next chain", () => {
		let game = arena({ right: weapon("long-sword") });
		finish(game, "long-sword");
		press(game, "right", 1);
		finish(game, "long-sword");

		expect(awaitFlash(game)).toBe(true);
	});
});

test.each([...ONE_HANDED, ...TWO_HANDED, "bow"] as const)(
	"pressing over and over never links with a %s",
	(kind) => {
		for (let button of ["right", "left"] as const) {
			for (let every of [6, 8, 10]) {
				let game = arena({ right: weapon(kind) });
				let events: string[] = [];
				for (let step = 0; step < 600; step++) {
					game.hero.stamina = 100;
					let isDown = step % every < 3;
					events.push(...hold(game, { [button]: isDown }, FIXED_STEP));
				}
				expect(events).not.toContain("linked");
			}
		}
	},
);

describe("a link with nothing to pay for it", () => {
	test.each(["long-sword", "hammer", "bow"] as const)("fails with a %s, and says so", (kind) => {
		let game = atFlash(kind);
		game.hero.stamina = 1;
		let button: "right" | "left" = kind === "long-sword" ? "right" : "left";
		let events = press(game, button, 0.05);

		expect(events).toEqual(["tired"]);
		expect(game.hero.link).toBeNull();
	});

	test("of mana fails after the pause, and says so", () => {
		let game = mage("fireball");
		game.magic.mana = 1;
		hold(game, { spells: [true] }, FIXED_STEP);
		expect(game.hero.action.kind).toBe("swing");
		hold(game, {}, 0.15);

		expect(heard(game)).toEqual(["no-mana"]);
	});
});

describe("a spell", () => {
	test("in time leaves before the pause ends, for its usual mana", () => {
		let game = mage("fireball");
		let { mana } = game.magic;

		expect(hold(game, { spells: [true] }, FIXED_STEP)).toEqual(["linked"]);
		expect(game.hero.action.kind).toBe("free");
		hold(game, {}, FIXED_STEP);
		expect(heard(game)).toEqual(["cast"]);
		expect(game.magic.mana).toBeCloseTo(mana - SPELLBOOK.fireball.numbers.mana.from);
	});

	test("with a chant begins part of the way through it", () => {
		let game = mage("meteor");
		hold(game, { spells: [true] }, FIXED_STEP);
		let { chant } = game.magic;

		expect(chant!.time / chant!.length).toBeCloseTo(LINK.chant, 1);
		hold(game, {}, chant!.length * (1 - LINK.chant));
		expect(heard(game)).toEqual(["chanting", "cast"]);
	});

	test("begun later says its whole chant", () => {
		let game = mage("meteor");
		hold(game, {}, LINK.window + 0.1);
		hold(game, { spells: [true] }, FIXED_STEP);

		expect(game.magic.chant!.time).toBeLessThan(0.05);
	});

	test("still cooling down is no link", () => {
		let game = mage("fireball");
		hold(game, { spells: [true] }, FIXED_STEP);
		hold(game, {}, 0.4);
		finish(game, "long-sword");
		awaitFlash(game);

		expect(hold(game, { spells: [true] }, FIXED_STEP)).toEqual([]);
	});

	test("waits behind a raised shield", () => {
		let game = mage("fireball");
		game.progress.gear.left = plainShield("shield", "wood");

		expect(hold(game, { left: true, spells: [true] }, FIXED_STEP)).not.toContain("linked");
	});
});

test("the same buttons always play the same link", () => {
	let play = () => {
		let game = atFlash("long-sword");
		press(game, "right", 0.5);
		let { stamina, x, y } = game.hero;
		return { stamina, x, y };
	};

	expect(play()).toEqual(play());
});
