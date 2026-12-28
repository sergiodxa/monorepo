/**
 * The spells of sound played with the buttons of the game: what each does at its first level and with each of its
 * effects, that what rings never rings again, and how the llama spits and stuns with its steps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { joinAlly, keepStill } from "../../../../../test/pack";
import { ALLIES } from "../../../allies/kinds/index";
import { NO_CONTROLS } from "../../../engine";
import { strikeFoe } from "../../../strikes";
import { SPELLBOOK } from "../../spells";

import { BOOM, ECHO, RESONANCE } from "./balance";

/** Somebody who knows a spell, in the middle of a room with foes that take any number of hits. */
function bard(
	spell: SpellId,
	{
		at,
		foes = at.map(() => "skeleton" as const),
		level = 1,
	}: { at: ReadonlyArray<Vector>; foes?: ReadonlyArray<Fighter>; level?: number },
): Game {
	let game = createFight(foes, { awake: true });
	let { magic } = game.progress;
	magic.slots[0] = { spell, level, uses: 0 };
	game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	keepStill(game);
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, at[index]);
		foe.armor.protection = 0;
	}
	return game;
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** The life a foe has lost. */
function lost({ life }: Foe): number {
	return 1000 - life;
}

/** Strikes a foe as the character. */
function hit(game: Game, foe: Foe, bite = 1): void {
	strikeFoe(game, foe, { power: 5, direction: { x: 0, y: -1 }, bite } as never);
}

/** Has a foe stand and wait for a blow, out of any stun. */
function free(foe: Foe): void {
	foe.action = { kind: "hunt", time: 0 };
}

/** The seconds a foe is left open. */
function held({ action }: Foe): number {
	return action.kind === "stagger" ? action.length : 0;
}

describe("Echo", () => {
	/** How many times a wave hits a foe ahead, and where it bounced. */
	function throwAt(level: number): { bounces: number; hits: number; wall: number } {
		let game = bard("echo-wave", { at: [{ x: 160, y: 90 }], level });
		let foe = firstFoe(game);
		cast(game, "echo-wave");
		let hits = 0;
		let life = foe.life;
		let [bolt] = game.magic.field.bolts;
		let left = bolt!.bounces;
		let wall = 0;
		for (let time = 0; time < 5; time += 1 / 60) {
			game.step(NO_CONTROLS);
			Object.assign(foe, { x: 160, y: 90 });
			if (foe.life < life) hits++;
			life = foe.life;
			if (bolt!.bounces < left && wall === 0) wall = bolt!.y;
		}
		return { bounces: left - bolt!.bounces, hits, wall };
	}

	test("goes through a foe, comes back off the wall and hits it again", () => {
		let { bounces, hits, wall } = throwAt(1);
		expect(hits).toBeGreaterThan(1);
		expect(bounces).toBeGreaterThan(0);
		expect(wall).toBeLessThan(90);
	});

	test("crosses the room again after each wall", () => {
		let game = bard("echo-wave", { at: [{ x: 160, y: 90 }] });
		cast(game, "echo-wave");
		let bolt = game.magic.field.bolts[0]!;
		run(game, 2, { until: () => bolt.bounces < ECHO.bounces });
		expect(bolt.left).toBeGreaterThan(SPELLBOOK["echo-wave"].numbers.range - 10);
	});

	test("goes through everybody ahead", () => {
		let at = [
			{ x: 160, y: 130 },
			{ x: 160, y: 100 },
			{ x: 160, y: 70 },
		];
		let game = bard("echo-wave", { at });
		cast(game, "echo-wave");
		run(game, 0.5);
		expect(game.room.foes.map((foe) => lost(foe) > 0)).toEqual([true, true, true]);
	});

	test("bounces once more from level 5", () => {
		let left = [4, 5].map((level) => {
			let game = bard("echo-wave", { at: [{ x: 160, y: 90 }], level });
			cast(game, "echo-wave");
			return game.magic.field.bolts[0]!.bounces;
		});
		expect(left).toEqual([ECHO.bounces, ECHO.more]);
	});

	test("shows a ring at the wall", () => {
		let game = bard("echo-wave", { at: [{ x: 60, y: 60 }] });
		cast(game, "echo-wave");
		let bolt = game.magic.field.bolts[0]!;
		game.takeSpellEvents();
		run(game, 2, { until: () => bolt.bounces < ECHO.bounces });
		let rings = game.takeSpellEvents().filter(({ kind }) => kind === "impact");
		expect(rings).toHaveLength(2);
		expect(rings.at(-1)!.y).toBeLessThan(rings[0]!.y);
	});

	test("stuns from level 10", () => {
		let stunned = [9, 10].map((level) => {
			let game = bard("echo-wave", { at: [{ x: 160, y: 120 }], level });
			let foe = firstFoe(game);
			cast(game, "echo-wave");
			free(foe);
			run(game, 1, { until: () => lost(foe) > 0 });
			return held(foe);
		});
		expect(stunned[0]!).toBeLessThan(SPELLBOOK["echo-wave"].stun!);
		expect(stunned[1]!).toBeGreaterThanOrEqual(SPELLBOOK["echo-wave"].stun!);
	});
});

describe("Boom", () => {
	/** The characters stands at 160, 165 in these fights. */
	const HERO = { x: 160, y: 165 };

	test("hurts and stuns every foe around, and nobody further", () => {
		let at = [
			{ x: HERO.x - 30, y: HERO.y },
			{ x: HERO.x + 30, y: HERO.y },
			{ x: HERO.x, y: HERO.y - BOOM.radius - 12 },
		];
		let game = bard("boom", { at });
		for (let foe of game.room.foes) free(foe);
		cast(game, "boom");
		run(game, BOOM.falls + 0.02);
		let [left, right, far] = game.room.foes as [Foe, Foe, Foe];
		expect([left, right, far].map((foe) => lost(foe) > 0)).toEqual([true, true, false]);
		expect(held(left)).toBeGreaterThanOrEqual(SPELLBOOK.boom.stun!);
		expect(held(right)).toBeGreaterThanOrEqual(SPELLBOOK.boom.stun!);
	});

	test("reaches further from level 5", () => {
		let reached = [4, 5].map((level) => {
			let game = bard("boom", { at: [{ x: HERO.x, y: HERO.y - BOOM.radius - 10 }], level });
			cast(game, "boom");
			run(game, 0.3);
			return lost(firstFoe(game)) > 0;
		});
		expect(reached).toEqual([false, true]);
	});

	test("pushes far from level 10", () => {
		let gone = [9, 10].map((level) => {
			let game = bard("boom", { at: [{ x: HERO.x, y: HERO.y - 30 }], level });
			cast(game, "boom");
			run(game, 1);
			return HERO.y - 30 - firstFoe(game).y;
		});
		expect(gone[1]!).toBeGreaterThan(gone[0]! + 5);
	});

	test("bursts once more from level 20, weaker", () => {
		let falls = [19, 20].map((level) => {
			let game = bard("boom", { at: [{ x: HERO.x, y: HERO.y - 30 }], level });
			run(game, 0.05, { controls: { spells: [true] } });
			game.takeSpellEvents();
			run(game, BOOM.falls + BOOM.again + 0.1);
			return game.takeSpellEvents().filter(({ kind }) => kind === "explosion").length;
		});
		expect(falls).toEqual([1, 2]);
		expect(BOOM.share).toBeLessThan(1);
	});
});

describe("Resonance", () => {
	const TOGETHER = [
		{ x: 140, y: 100 },
		{ x: 160, y: 100 },
		{ x: 180, y: 100 },
	];

	/** A place that rings with three foes in it, once its first hit has passed. */
	function ringing(level = 1, at: ReadonlyArray<Vector> = TOGETHER): Game {
		let game = bard("resonance", { at, level });
		cast(game, "resonance");
		run(game, 0.1);
		for (let foe of game.room.foes) foe.life = 1000;
		return game;
	}

	test("has a blow on a foe hurt the others in the place, and only once", () => {
		let game = ringing();
		expect(game.magic.field.zones).toHaveLength(1);
		let [one, two, three] = game.room.foes as [Foe, Foe, Foe];
		hit(game, one);
		let own = lost(one);
		game.step(NO_CONTROLS);
		game.step(NO_CONTROLS);
		let rung = [lost(two), lost(three)];
		expect(rung.every((life) => life > 0)).toBe(true);
		run(game, 1.5);
		expect(lost(one)).toBe(own);
		expect([lost(two), lost(three)]).toEqual(rung);
	});

	test("ends in itself where two places cross", () => {
		let game = ringing();
		let [zone] = game.magic.field.zones;
		game.magic.field.zones.push({ ...zone!, next: new Map() });
		let [one, two] = game.room.foes as [Foe, Foe];
		hit(game, one);
		run(game, 0.1);
		let rung = lost(two);
		run(game, 1.5);
		expect(lost(two)).toBe(rung);
	});

	test("leaves out whoever is outside", () => {
		let game = ringing(1, [TOGETHER[0]!, TOGETHER[1]!, { x: 280, y: 60 }]);
		let [one, two, far] = game.room.foes as [Foe, Foe, Foe];
		hit(game, far);
		run(game, 0.1);
		expect([lost(one), lost(two)]).toEqual([0, 0]);
		let before = lost(far);
		hit(game, one);
		run(game, 0.1);
		expect(lost(far)).toBe(before);
		expect(lost(two)).toBeGreaterThan(0);
	});

	test("rings with the blows of an ally too", () => {
		let game = ringing();
		joinAlly(game, "wolf", { x: 140, y: 118 });
		let [, , three] = game.room.foes as [Foe, Foe, Foe];
		run(game, 6, { until: () => lost(three) > 0 });
		expect(lost(three)).toBeGreaterThan(0);
	});

	test("is larger from level 5 and lasts longer from level 10", () => {
		let zones = [1, 5, 10].map((level) => ringing(level).magic.field.zones[0]!);
		expect(zones.map(({ radius }) => radius)).toEqual([
			RESONANCE.radius,
			RESONANCE.wider,
			RESONANCE.wider,
		]);
		expect(zones.map(({ length }) => length)).toEqual([
			RESONANCE.time,
			RESONANCE.time,
			RESONANCE.longer,
		]);
	});

	test("stuns with its rings from level 20, each foe once in a while", () => {
		let stuns = [19, 20].map((level) => {
			let game = ringing(level);
			let [one, two] = game.room.foes as [Foe, Foe];
			return [0, RESONANCE.every + 0.05].map((wait) => {
				run(game, wait);
				free(two);
				hit(game, one);
				run(game, 0.04);
				return held(two) >= SPELLBOOK.resonance.stun!;
			});
		});
		expect(stuns).toEqual([
			[false, false],
			[true, false],
		]);
	});

	test("bursts at its end from level 35, once it has heard a blow", () => {
		let bursts = [
			[34, true],
			[35, true],
			[35, false],
		].map(([level, isHit]) => {
			let game = ringing(level as number);
			let [one] = game.room.foes as [Foe];
			if (isHit === true) hit(game, one);
			run(game, 0.1);
			let before = lost(one);
			run(game, RESONANCE.longer);
			expect(game.magic.field.zones).toEqual([]);
			return lost(one) > before;
		});
		expect(bursts).toEqual([false, true, false]);
	});
});

describe("the Celestial Llama", () => {
	const { hooves } = ALLIES.llama;

	/** A llama that has risen, in front of a foe that stands still. */
	function herd(level = 1): { ally: Ally; foe: Foe; game: Game } {
		let game = bard("celestial-llama", { at: [{ x: 160, y: 60 }], level });
		let ally = joinAlly(game, "llama", { x: 160, y: 130 }, level);
		return { ally, foe: firstFoe(game), game };
	}

	test("spits from afar, two at once from level 35", () => {
		let shots = [34, 35].map((level) => {
			let { ally, foe, game } = herd(level);
			run(game, 4, { until: () => game.darts.length > 0 });
			expect(Math.hypot(ally.x - foe.x, ally.y - foe.y)).toBeGreaterThan(50);
			return game.darts.length;
		});
		expect(shots).toEqual([1, 2]);
	});

	test("trots up to its foe after it spits and stuns it with its steps", () => {
		let { ally, foe, game } = herd();
		run(game, 4, { until: () => ally.action.kind === "rest" });
		run(game, 1, { until: () => game.darts.length === 0 });
		free(foe);
		let nearest = Infinity;
		let longest = 0;
		let events = run(game, 1.2, {
			until: () => {
				foe.x = 160;
				foe.y = 60;
				nearest = Math.min(nearest, Math.hypot(ally.x - foe.x, ally.y - foe.y));
				longest = Math.max(longest, held(foe));
				return false;
			},
		});
		expect(events).toContain("ally-step");
		expect(nearest).toBeLessThan(hooves!.radius);
		expect(longest).toBeGreaterThanOrEqual(hooves!.stun);
	});

	test("steps in silence with nobody to fight", () => {
		let { ally, game } = herd();
		game.room.foes = [];
		game.hero.x = 60;
		let from = ally.walked;
		let events = run(game, 1.5);
		expect(ally.walked).toBeGreaterThan(from + hooves!.apart);
		expect(events).not.toContain("ally-step");
	});

	test("rings further with its steps from level 5", () => {
		let radius = [4, 5].map((level) => {
			let { game } = herd(level);
			for (let time = 0; time < 6; time += 1 / 60) {
				game.step(NO_CONTROLS);
				let step = game.takeEvents().find(({ kind }) => kind === "ally-step");
				if (step !== undefined) return step.radius;
			}
			return null;
		});
		expect(radius).toEqual([hooves!.radius, hooves!.wider]);
	});

	test("slows what it hits from level 10", () => {
		let slowed = [9, 10].map((level) => {
			let { foe, game } = herd(level);
			run(game, 4, { until: () => lost(foe) > 0 });
			return (foe.slowed ?? 0) > 0;
		});
		expect(slowed).toEqual([false, true]);
	});
});
