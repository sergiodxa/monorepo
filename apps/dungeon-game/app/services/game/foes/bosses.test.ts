/**
 * The bosses through their phases: half of the life bar begins the next one, nothing skips it, and each has
 * the opening that beats it, such as the wall the Minotaur runs into.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { BOSS_BAR } from "../balance";
import { isKing, KINGS } from "../kings/kinds";
import { isLord, LORDS } from "../lords/kinds";
import { isHead, TIAMAT_HEADS } from "../tiamat/kinds";
import { GODS } from "../types";

import type { BossSpecies } from "./bosses";

import { phasesOf, styleOf } from "./adventurer";
import { BOSS_OF, BOSSES, GUARDS, hasBar, isBoss } from "./bosses";
import { createFoe } from "./create";
import { mindOf } from "./mind";
import { SPECIES } from "./species";
import { barOf, isBeaten, isTired, movesOf, phaseOf, signalOf, turningPointOf } from "./state";

/** Every boss that fights on its own, as the heads of Tiamat never do. */
const NAMES = (Object.keys(BOSSES) as BossSpecies[]).filter((species) => !isHead(species));

/** Every species. */
const SPECIES_NAMES = Object.keys(SPECIES) as FoeSpecies[];

/** A fight with a boss in one of its phases, once it is done roaring. */
function inPhase(species: BossSpecies, phase: number): { boss: Foe; game: Game } {
	let isFurious = phase === 2;
	let at = { x: 160, y: 80 };
	let game = createFight([{ species, at, isFurious }], { awake: true, floor: 14 });
	let boss = firstFoe(game);
	run(game, 0.1);
	for (let turn = 0; turn < (hasBar(species) ? Math.min(1, phase) : phase); turn++) {
		boss.life = hasBar(species) ? turningPointOf(boss) : boss.life - 1;
		run(game, 0.05);
		run(game, 3, { until: () => !mindOf(boss).turning });
	}
	return { boss, game };
}

describe.each(NAMES.filter((name) => !isKing(name)))("%s", (species) => {
	test("has three ways to fight", () => {
		expect(BOSSES[species].role).toBe(isLord(species) ? "lord" : "boss");
		expect(BOSSES[species].phases).toHaveLength(3);
	});

	test.each([0, 1, 2])("attacks in phase %i, always with a signal", (phase) => {
		let { boss, game } = inPhase(species, phase);
		expect(phaseOf(boss)).toBe(phase);
		let used = new Set<string>();
		for (let step = 0; step < 60 * 14; step++) {
			game.hero.wounds = 0;
			run(game, 1 / 61);
			if (signalOf(boss) !== null && boss.action.kind === "windup") used.add(boss.action.move!);
		}
		let known = movesOf(game, boss).map(({ id }) => id);

		expect(used.size).toBeGreaterThan(0);
		for (let move of used) expect(known).toContain(move);
	});

	test("a hit its armor stops moves nothing", () => {
		let { boss, game } = inPhase(species, 0);
		boss.shield = null;
		run(game, 6, { until: () => signalOf(boss) !== null });
		game.strikeFoe(boss, { power: 0.01, direction: { x: 0, y: -1 } });
		run(game, 0.02);

		expect(signalOf(boss)).not.toBeNull();
	});
});

describe.each(NAMES.filter(hasBar))("the life bar of %s", (species) => {
	test("goes down by the power of each hit, up to a share of it", () => {
		let { boss, game } = inPhase(species, 0);
		boss.shield = null;
		boss.armor.condition = 0;
		boss.action = { kind: "rest", time: 0, length: 9 };
		expect(barOf(boss)).toBe(1);

		let hit = (power: number): number => {
			let before = barOf(boss)!;
			game.strikeFoe(boss, { power, direction: { x: 0, y: -1 } });
			return before - barOf(boss)!;
		};
		let [weak, twice] = [hit(0.3), hit(0.6)];
		expect(weak).toBeGreaterThan(0);
		expect(twice).toBeCloseTo(weak * 2);
		expect(hit(1e9)).toBeCloseTo(mindOf(boss).limits.most);
	});

	test.each([
		[1, false],
		[2, true],
	])("no hit goes past half, where it roars and turns to phase %i", (phase, isFurious) => {
		let at = { x: 160, y: 80 };
		let game = createFight([{ species, at, isFurious }], { awake: true, floor: 14 });
		let boss = firstFoe(game);
		run(game, 0.1);
		boss.shield = null;
		for (let hit = 0; hit < 12; hit++) wound(game, boss);
		expect(barOf(boss)).toBe(BOSS_BAR.turns);
		expect(phaseOf(boss)).toBe(0);

		expect(run(game, 0.05)).toContain("roared");
		expect(phaseOf(boss)).toBe(phase);
		wound(game, boss);
		expect(barOf(boss)).toBe(BOSS_BAR.turns);

		run(game, 3, { until: () => !mindOf(boss).turning });
		wound(game, boss);
		expect(barOf(boss)).toBeLessThan(BOSS_BAR.turns);
	});

	test("ends the fight when it is empty, with one change only", () => {
		let { boss, game } = inPhase(species, 1);
		let events: string[] = [];
		for (let hit = 0; hit < 20 && boss.life > 0; hit++) {
			boss.shield = null;
			wound(game, boss);
			game.hero.wounds = 0;
			events.push(...run(game, 0.1));
		}
		expect(barOf(boss)).toBe(0);
		expect(events).toContain("fell");
		expect(events).not.toContain("roared");
	});
});

test("no other foe has a life bar", () => {
	let barred = SPECIES_NAMES.filter((species) => {
		return barOf(createFoe(1, species, { x: 0, y: 0 })) !== null;
	});
	expect(new Set(barred)).toEqual(new Set([...GUARDS, ...KINGS, ...LORDS, ...TIAMAT_HEADS]));
});

describe("the Minotaur", () => {
	test("is stunned by the wall it runs into, which leaves it open", () => {
		let { boss, game } = inPhase("minotaur", 0);
		let whole = boss.armor.protection;
		run(game, 8, {
			until: () => {
				Object.assign(game.hero, { x: 160, y: 160, wounds: 0 });
				if (boss.action.kind === "charge") Object.assign(game.hero, { x: 40, y: 60 });
				return boss.action.kind === "stagger";
			},
		});
		run(game, 0.03);

		expect(boss.action).toMatchObject({ kind: "stagger", length: 2.2 });
		expect(boss.armor.protection).toBeLessThan(whole / 2);
	});

	test("breaks the pillars it runs into from half of its life on", () => {
		let { boss, game } = inPhase("minotaur", 1);
		let pillars = () => game.room.tiles.join("").split("o").length - 1;
		expect(pillars()).toBe(4);
		Object.assign(boss, { x: 40, y: 92, facing: "right" });
		Object.assign(game.hero, { x: 200, y: 92 });
		let charge = movesOf(game, boss).find(({ kind }) => kind === "run")!;
		boss.action = {
			kind: "charge",
			time: 0,
			aim: { x: 1, y: 0 },
			struck: false,
			move: charge.id,
		};
		mindOf(boss).doing = boss.action;
		let events = run(game, 1.4);

		expect(events).toContain("crumbled");
		expect(pillars()).toBeLessThan(4);
	});

	test("swings its axe without a pause until it tires", () => {
		let { boss, game } = inPhase("minotaur", 2);
		let swings = 0;
		run(game, 20, {
			until: () => {
				Object.assign(game.hero, { x: boss.x, y: Math.min(165, boss.y + 24), wounds: 0 });
				if (boss.action.kind === "windup" && boss.action.time < 1 / 60) swings++;
				return isTired(boss);
			},
		});

		expect(isTired(boss)).toBe(true);
		expect(swings).toBeGreaterThan(3);
	});
});

describe("minions", () => {
	test.each([
		["arachne", "spider"],
		["hydra", "eel"],
		["talos", "imp"],
		["fenrir", "ice-wolf"],
	] as const)("%s calls some %ss in its second phase, once", (species, minion) => {
		let { game } = inPhase(species, 1);
		run(game, 5, { until: () => game.room.foes.length > 1 });
		expect(game.room.foes.slice(1).map((foe) => foe.species)).toEqual([minion, minion]);

		game.room.foes = game.room.foes.slice(0, 1);
		for (let time = 0; time < 12; time++) {
			game.hero.wounds = 0;
			run(game, 1);
		}
		expect(game.room.foes).toHaveLength(1);
	});
});

test("a boss that ends on top of the character moves aside, so both can be seen", () => {
	let { boss, game } = inPhase("minotaur", 0);
	Object.assign(boss, { x: 160, y: 100 });
	Object.assign(game.hero, { x: 162, y: 104, wounds: 0 });
	boss.action = { kind: "rest", time: 0, length: 9 };
	run(game, 1);

	expect(Math.hypot(boss.x - game.hero.x, boss.y - game.hero.y)).toBeGreaterThan(18);
});

describe("the one who went before", () => {
	test("has three wounds, and each starts the next phase with a roar, when nothing hurts them", () => {
		let { boss, game } = inPhase("forerunner", 0);
		expect(boss.life).toBe(3);
		boss.shield = null;
		boss.life = 2.5;
		run(game, 0.05);
		boss.life = 2;
		expect(run(game, 0.05)).toContain("roared");
		expect(phaseOf(boss)).toBe(1);

		wound(game, boss);
		expect(boss.life).toBe(2);
	});

	test("lose one wound at most to the hardest hit there is", () => {
		let { boss, game } = inPhase("forerunner", 0);
		boss.shield = null;
		boss.action = { kind: "rest", time: 0, length: 9 };
		wound(game, boss);

		expect(boss.life).toBe(2);
	});

	test("yields instead of falling, and nothing hurts them after it", () => {
		let { boss, game } = inPhase("forerunner", 2);
		boss.shield = null;
		run(game, 1);
		boss.life = 0.01;
		mindOf(boss).life = 0.01;
		boss.armor.condition = 0;
		boss.action = { kind: "rest", time: 0, length: 9 };
		wound(game, boss);
		let events = run(game, 0.05);

		expect(events).toContain("yielded");
		expect(events).not.toContain("fell");
		expect(game.room.foes).toEqual([boss]);
		expect(isBeaten(boss)).toBe(true);

		wound(game, boss);
		run(game, 2);
		expect(boss.action.kind).toBe("yield");
		expect(game.room.crystals).toEqual([]);
	});

	test.each([
		["tyr", true],
		["neith", false],
		["thor", false],
	])("with %s as the god, carries a shield: %s", (god, carries) => {
		let game = createFight(["forerunner"], { awake: true, floor: 75, god });
		let boss = firstFoe(game);
		let { protection } = mindOf(boss);
		run(game, 0.1);

		expect(boss.shield !== null).toBe(carries);
		expect(mindOf(boss).protection < protection).toBe(!carries);
	});

	test("fights in the style of the god the character chose", () => {
		let styles = GODS.map((god) => JSON.stringify([styleOf(god).shield, phasesOf(god)]));

		expect(new Set(styles).size).toBe(GODS.length);
	});
});

test("every stratum has a boss of its own, and the Abyss as well", () => {
	let guards = Object.values(BOSS_OF);

	expect(new Set(guards).size).toBe(6);
	for (let species of guards) expect(isBoss(species)).toBe(true);
});

test("the fire of Fafnir is gone from the floor before anybody it caught could burn twice", () => {
	let fires = (SPECIES.fafnir.phases ?? [])
		.flatMap(({ moves }) => moves)
		.filter((move) => move.kind === "slam" && move.mark === "fire");

	expect(fires).toHaveLength(2);
	for (let fire of fires) expect(fire).toHaveProperty("lasts", 0.5);
});
