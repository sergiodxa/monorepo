/**
 * Energy played with the buttons of the game: the orb that flies after its foe, the beam that goes on with its
 * button and never makes another one wait, the burst of the mana that is left and the being that gives some back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Controls, Foe, Hero, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { feed } from "../allies/hits";
import { ALLIES } from "../allies/kinds/index";
import { createAlly } from "../allies/state";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";

import type { SpellId } from "./spells";

import { BEAM, OVERFLOW } from "./branches/energy/balance";
import { SPELLBOOK, SPELLS, statsAt } from "./spells";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** The life of every foe, which no test takes whole. */
const LIFE = 1000;

/** Holds the button of the first spell. */
const HELD: Partial<Controls> = { spells: [true] };

/** A character who knows a spell of energy, with foes that take any number of hits and stay where they are. */
function mage(spell: SpellId, at: ReadonlyArray<Vector> = [], level = 1): Game {
	let game = createFight(
		at.map(() => "skeleton" as const),
		{ awake: true },
	);
	Object.assign(game.hero, HERO, { facing: "up" });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest(game.magicStats);
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: LIFE }, at[index]);
		foe.armor = { protection: 0, condition: 0 };
		foe.shield = null;
		foe.action = { kind: "stagger", time: 0, length: 600, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go with a tap. */
function cast(game: Game, spell: SpellId): void {
	let { chant } = SPELLBOOK[spell].numbers;
	run(game, Math.max(chant + 0.05, FIXED_STEP), { controls: HELD });
	game.step(NO_CONTROLS);
}

/** The life a foe has lost. */
function lost(foe: Foe): number {
	return LIFE - foe.life;
}

/** Whether the beam is lit in a room, without what is left of one that has ended. */
function isBeaming(game: Game): boolean {
	return game.magic.going !== null;
}

describe("the orb of energy", () => {
	test("turns after a foe it was not aimed at", () => {
		let game = mage("energy-orb", [{ x: 95, y: 80 }]);
		run(game, FIXED_STEP, { controls: { ...HELD, aim: { x: -0.1, y: -1 } } });
		run(game, 0.4, { controls: { ...HELD, aim: { x: -0.1, y: -1 } } });
		game.step(NO_CONTROLS);
		run(game, 1.5);
		expect(lost(firstFoe(game))).toBeGreaterThan(0);
	});

	test("leaves alone a foe behind something solid", () => {
		let game = mage("energy-orb", [{ x: 120, y: 74 }]);
		game.hero.x = 120;
		game.hero.y = 112;
		cast(game, "energy-orb");
		run(game, 1.5);
		expect(lost(firstFoe(game))).toBe(0);
	});

	test("goes on to a second foe from level 5, and three leave from level 10", () => {
		let pair = [
			{ x: 160, y: 110 },
			{ x: 190, y: 100 },
		];
		let [first, second] = [mage("energy-orb", pair), mage("energy-orb", pair, 5)];
		for (let game of [first, second]) {
			cast(game, "energy-orb");
			run(game, 1.5);
		}
		let reached = (game: Game) => game.room.foes.filter((foe) => lost(foe) > 0).length;
		expect([reached(first), reached(second)]).toEqual([1, 2]);
		let third = mage("energy-orb", [], 10);
		cast(third, "energy-orb");
		expect(third.magic.field.bolts).toHaveLength(3);
	});
});

describe("the beam of energy", () => {
	/** Foes one behind another in front of the character. */
	const LINE: ReadonlyArray<Vector> = [
		{ x: 160, y: 130 },
		{ x: 160, y: 100 },
		{ x: 160, y: 70 },
	];

	test("leaves in the same step the button goes down, and crosses everyone in its way", () => {
		let game = mage("energy-beam", LINE);
		game.step({ ...NO_CONTROLS, ...HELD });
		expect(isBeaming(game)).toBe(true);
		run(game, 0.1, { controls: HELD });
		expect(game.room.foes.map((foe) => lost(foe) > 0)).toEqual([true, true, true]);
	});

	test("goes on while the button is held and ends with it", () => {
		let game = mage("energy-beam", LINE);
		run(game, 1, { controls: HELD });
		let early = lost(firstFoe(game));
		run(game, 1, { controls: HELD });
		expect(lost(firstFoe(game))).toBeGreaterThan(early * 1.8);
		game.step(NO_CONTROLS);
		expect(isBeaming(game)).toBe(false);
		run(game, BEAM.fades + 0.05);
		let end = lost(firstFoe(game));
		expect(game.magic.field.zones).toEqual([]);
		run(game, 1);
		expect(lost(firstFoe(game))).toBe(end);
	});

	test("costs its mana by the second, and a tap no more than its first moment", () => {
		let { mana } = statsAt("energy-beam", 1);
		let least = SPELLBOOK["energy-beam"].held!.least;
		let tapped = mage("energy-beam");
		cast(tapped, "energy-beam");
		expect(tapped.magicStats.mana - tapped.magic.mana).toBeCloseTo(mana * least, 1);
		let held = mage("energy-beam");
		run(held, 2, { controls: HELD });
		expect(held.magicStats.mana - held.magic.mana).toBeCloseTo(mana * 2, 0);
	});

	test("asks for a wait as long as the time it was held, up to its whole one", () => {
		let waitAfter = (seconds: number) => {
			let game = mage("energy-beam");
			for (let time = 0; time < seconds; time += FIXED_STEP) {
				game.magic.mana = game.magicStats.mana;
				run(game, FIXED_STEP, { controls: HELD });
			}
			let waited = 0;
			do {
				game.step(NO_CONTROLS);
				waited += FIXED_STEP;
			} while (game.magic.status(0)!.cooling > 0);
			return waited;
		};
		let [short, half, whole, longer] = [0.1, BEAM.full / 2, BEAM.full, BEAM.full + 1].map(
			waitAfter,
		);
		expect(short).toBeLessThan(half! / 2);
		expect(half).toBeCloseTo(whole! / 2, 1);
		expect(longer).toBeCloseTo(whole!, 1);
	});

	test("ends by itself with no mana, and then has to wait", () => {
		let game = mage("energy-beam");
		game.magic.mana = statsAt("energy-beam", 1).mana + 1;
		run(game, 1.5, { controls: HELD });
		expect(isBeaming(game)).toBe(false);
		expect(game.magic.status(0)!.cooling).toBeGreaterThan(0);
		run(game, 1, { controls: HELD });
		expect(isBeaming(game)).toBe(false);
	});

	test.each([
		["a swing", { right: true }, ({ action }) => action.kind === "swing"],
		["a guard", { left: true }, ({ guard }) => guard !== null],
		["a roll", { dodge: true, move: { x: 1, y: 0 } }, ({ action }) => action.kind === "dodge"],
	] satisfies Array<[string, Partial<Controls>, (hero: Hero) => boolean]>)(
		"%s answers as soon as without it, with the beam still held",
		(_, controls, isDone) => {
			let steps = (game: Game, held: Partial<Controls>): number => {
				for (let step = 1; step < 30; step++) {
					game.step({ ...NO_CONTROLS, ...held, ...controls });
					if (isDone(game.hero)) return step;
				}
				return Infinity;
			};
			let [idle, busy] = [mage("energy-beam", LINE), mage("energy-beam", LINE)];
			run(busy, 0.5, { controls: HELD });
			let usual = steps(idle, {});
			expect(usual).toBeLessThan(Infinity);
			expect(steps(busy, HELD)).toBe(usual);
		},
	);

	test("the button of another spell is answered at once too", () => {
		let game = mage("energy-beam", LINE);
		game.progress.magic.slots[1] = { spell: "spark", level: 1, uses: 0 };
		run(game, 0.5, { controls: HELD });
		game.step({ ...NO_CONTROLS, spells: [true, true] });
		game.step({ ...NO_CONTROLS, spells: [true, false] });
		expect(isBeaming(game)).toBe(false);
		expect(game.takeSpellEvents()).toContainEqual(
			expect.objectContaining({ kind: "cast", spell: "spark" }),
		);
	});

	test("follows the right stick or a finger while the character walks another way", () => {
		let game = mage("energy-beam", [{ x: 90, y: 165 }]);
		run(game, 0.3, { controls: HELD });
		expect(lost(firstFoe(game))).toBe(0);
		run(game, 0.6, { controls: { ...HELD, aim: { x: -1, y: 0 }, move: { x: 0, y: -1 } } });
		expect(game.hero.y).toBeLessThan(HERO.y);
		expect(lost(firstFoe(game))).toBeGreaterThan(0);
	});

	test("turns with the keys that move the character when nothing else aims", () => {
		let game = mage("energy-beam", [{ x: 90, y: 165 }]);
		run(game, 0.8, { controls: { ...HELD, move: { x: -1, y: 0 } } });
		expect(lost(firstFoe(game))).toBeGreaterThan(0);
	});

	test("stops at a wall, and goes on from it at level 20", () => {
		let behind = { x: 120, y: 74 };
		let plain = mage("energy-beam", [behind]);
		let trained = mage("energy-beam", [behind], 20);
		for (let game of [plain, trained]) {
			game.hero.x = 120;
			game.hero.y = 118;
			run(game, 0.5, { controls: HELD });
			expect(lost(firstFoe(game))).toBe(0);
		}
		expect(plain.magic.field.zones).toHaveLength(1);
		expect(trained.magic.field.zones).toHaveLength(2);
	});

	test("ends when the character is hurt", () => {
		let game = mage("energy-beam");
		run(game, 0.3, { controls: HELD });
		game.strikeHero({ power: 100, direction: { x: 0, y: 1 } });
		game.step({ ...NO_CONTROLS, ...HELD });
		expect(isBeaming(game)).toBe(false);
	});
});

describe("an overflow", () => {
	/** The life a cast of a trained mage takes, with the bar filled up to a share of it as the spell leaves. */
	function taken(share: number, level = 1): number {
		let game = mage("overflow", [{ x: 160, y: 130 }], level);
		game.progress.attributes.magic = 100;
		let { chant } = SPELLBOOK.overflow.numbers;
		run(game, chant, { controls: HELD });
		run(game, 0.1, { controls: HELD });
		game.magic.mana = game.magicStats.mana * share;
		game.step(NO_CONTROLS);
		run(game, 1.5);
		return lost(firstFoe(game));
	}

	test("is stronger the fuller the bar is, within its two ends", () => {
		let [empty, half, full] = [taken(0.2), taken(0.6), taken(1)];
		expect(half).toBeGreaterThan(empty);
		expect(full).toBeGreaterThan(half);
		expect(full / empty).toBeLessThanOrEqual(OVERFLOW.full / OVERFLOW.empty + 0.01);
	});

	test("sends a second wave from level 35", () => {
		expect(taken(1, 35)).toBeGreaterThan(taken(1, 34) * 1.4);
	});
});

describe("the being of energy", () => {
	/** A foe it can shoot for as long as a test needs. */
	const TARGET: Vector = { x: 160, y: 90 };

	test("shoots on its own, and gives mana back only up to its limit", () => {
		let game = mage("energy-spirit", [TARGET]);
		let ally = createAlly("energy-spirit", { x: 180, y: 140 }, { level: 1 });
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
		run(game, 6);
		expect(lost(firstFoe(game))).toBeGreaterThan(1);
		expect(ally.fed).toBeGreaterThan(0);
		let { most } = ALLIES["energy-spirit"].feeds!;
		for (let hit = 0; hit < 500; hit++) feed(game, ally);
		expect(ally.fed).toBeCloseTo(most);
	});

	test.each([1, 9, 10, 35, 50])("never gives back what calling it costs at level %i", (level) => {
		let { feeds } = ALLIES["energy-spirit"];
		let most = level >= 10 ? feeds!.more.most : feeds!.most;
		expect(most).toBeLessThan(statsAt("energy-spirit", level).mana * 0.6);
	});
});

test("only the beam goes on with its button, and it takes no chant", () => {
	let held = SPELLS.filter((spell) => SPELLBOOK[spell].held !== undefined);
	expect(held).toEqual(["energy-beam"]);
	expect(SPELLBOOK["energy-beam"].numbers.chant).toBe(0);
});
