/**
 * Plays the spells of water with a whole game: what soaks, the floor that bursts under a foe, and the wave that
 * takes foes along, with what stops it and whom it cannot move.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";
import { isDoorway, TILE } from "../floor";
import { isBlocked } from "../movement";
import { isSoaked } from "../weapons/effects";

import type { SpellId } from "./spells";

import { SOAKED } from "./balance";
import { GEYSER, TIDE } from "./branches/water/balance";
import { SPELLBOOK } from "./spells";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** The upper wall of the room of these tests, where a wave that goes up ends. */
const WALL = 3 * TILE;

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at: ReadonlyArray<Vector>;
}

/** A character who knows a spell of water, with foes that take any number of hits and stay where they are. */
function mage(spell: SpellId, { at, foes, level = 1 }: Setting): Game {
	let game = createFight(foes ?? at.map(() => "skeleton" as const), { awake: true });
	Object.assign(game.hero, HERO, { facing: "up" });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go with a tap. */
function cast(game: Game, spell: SpellId): void {
	let { chant } = SPELLBOOK[spell].numbers;
	run(game, Math.max(chant + 0.05, FIXED_STEP), { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** Whether a foe has been hit, in its armor or past it. */
function isHurt(foe: Foe): boolean {
	return foe.armor.condition < 1 || foe.life < 1000;
}

/** The places where a crash was heard. */
function crashesIn(game: Game): number {
	return game.takeSpellEvents().filter(({ kind }) => kind === "impact").length;
}

describe("soaking", () => {
	test.each(["water-jet", "geyser", "tidal-wave"] as const)(
		"%s soaks from the first level, and for longer from the fifth",
		(spell) => {
			let left = [1, 5].map((level) => {
				let game = mage(spell, { level, at: [{ x: 160, y: 130 }] });
				let foe = firstFoe(game);
				cast(game, spell);
				for (let step = 0; step < 200 && !isSoaked(foe); step++) game.step(NO_CONTROLS);
				return foe.soaked;
			});
			expect(left[0]).toBeCloseTo(SOAKED.brief, 1);
			expect(left[1]).toBeCloseTo(SOAKED.long, 1);
		},
	);
});

describe("a geyser", () => {
	test("bubbles first, and whoever walks out of the circle stays dry", () => {
		let game = mage("geyser", { at: [{ x: 160, y: 120 }] });
		cast(game, "geyser");
		run(game, GEYSER.warns - 0.1);
		expect(isHurt(firstFoe(game))).toBe(false);
		firstFoe(game).x += GEYSER.radius + 4;
		run(game, 0.2);
		expect(isHurt(firstFoe(game))).toBe(false);
	});

	test("bursts under up to three foes once it has learned to, and hits each of them once", () => {
		let at = [120, 160, 200].map((x) => ({ x, y: 110 }));
		let alone = mage("geyser", { level: 10, at });
		cast(alone, "geyser");
		run(alone, 1);
		expect(alone.room.foes.filter(isHurt)).toHaveLength(1);
		let many = mage("geyser", { level: 20, at });
		cast(many, "geyser");
		expect(many.magic.field.falls).toHaveLength(3);
		run(many, 1);
		expect(many.room.foes.filter(isHurt)).toHaveLength(3);
	});
});

describe("a tidal wave", () => {
	test("carries a foe along until the wall, where it crashes once", () => {
		let game = mage("tidal-wave", { at: [{ x: 160, y: 140 }] });
		cast(game, "tidal-wave");
		run(game, 0.3);
		expect(firstFoe(game).y).toBeLessThan(120);
		game.takeSpellEvents();
		let before = firstFoe(game).life;
		run(game, 1);
		expect(firstFoe(game).y).toBeLessThan(WALL + 10);
		expect(isBlocked(game, firstFoe(game))).toBe(false);
		expect(firstFoe(game).life).toBeLessThan(before);
		expect(crashesIn(game)).toBeGreaterThan(0);
	});

	test("goes on past a foe too heavy to go with it, and never moves one fixed to the floor", () => {
		let moved = (["skeleton", "minotaur", "turret"] as const).map((species) => {
			let game = mage("tidal-wave", { foes: [species], at: [{ x: 160, y: 140 }] });
			cast(game, "tidal-wave");
			run(game, 0.4);
			expect(isSoaked(firstFoe(game))).toBe(true);
			return 140 - firstFoe(game).y;
		});
		expect(moved[1]).toBeLessThan(moved[0]! * 0.4);
		expect(moved[2]).toBe(0);
	});

	test("never leaves anybody in a doorway or in a wall, wherever it is thrown from", () => {
		for (let x = 40; x <= 280; x += 24) {
			let game = mage("tidal-wave", { level: 35, at: [{ x, y: 120 }] });
			game.hero.x = x;
			cast(game, "tidal-wave");
			run(game, 3.5);
			let [foe] = game.room.foes;
			expect(isBlocked(game, foe!)).toBe(false);
			expect(isDoorway(game.room, foe!.x, foe!.y)).toBe(false);
		}
	});

	test("stuns against the wall from level ten, but not as it touches", () => {
		let open = [5, 10].map((level) => {
			let game = mage("tidal-wave", { level, at: [{ x: 160, y: 70 }] });
			cast(game, "tidal-wave");
			firstFoe(game).action = { kind: "hunt", time: 0 };
			run(game, 0.95);
			let { action } = firstFoe(game);
			return action.kind === "stagger" ? action.length - action.time : 0;
		});
		expect(open[1]! - open[0]!).toBeGreaterThan(0.4);
	});

	test("is wider at level twenty, and a second wave follows it at thirty-five", () => {
		let swells = [10, 20, 35].map((level) => {
			let game = mage("tidal-wave", { level, at: [] });
			cast(game, "tidal-wave");
			return game.magic.field.zones.map(({ time }) => time);
		});
		expect(swells[0]).toHaveLength(TIDE.count);
		expect(swells[1]).toHaveLength(TIDE.more);
		expect(swells[2]!.filter((time) => time < 0)).toHaveLength(TIDE.more);
	});
});
