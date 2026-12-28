/**
 * The spells of the threads played with the buttons of the game: the needle, the nets that wait, the foes tied
 * to share their wounds, and the spider that wraps one after another.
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
import { GIANT_SPIDER } from "../../../allies/kinds/giant-spider";
import { createAlly } from "../../../allies/state";
import { NO_CONTROLS } from "../../../engine";
import { strikeFoe } from "../../../strikes";
import { SPELLBOOK } from "../../spells";

import { FATES, SILK, WEB } from "./balance";

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
}

/** Somebody who knows a spell, looking up from (160, 165) at foes that stand still and take any number of hits. */
function weaver(spell: SpellId, { at = [], foes, level = 1 }: Setting = {}): Game {
	let game = createFight(foes ?? at.map(() => "skeleton" as const), { awake: true, floor: 1 });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		hold(foe);
	}
	return game;
}

/** Leaves a foe standing where it is for longer than any test. */
function hold(foe: Foe): void {
	foe.action = { kind: "rest", time: 0, length: 60 };
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** Strikes a foe with the weapon hard enough to go through any armor. */
function strike(game: Game, foe: Foe): void {
	strikeFoe(game, foe, { power: 1000, direction: { x: 0, y: -1 } });
}

/** The life each foe has lost. */
function lost(game: Game): number[] {
	return game.room.foes.map(({ life }) => 1000 - life);
}

/** How many foes have been hurt or had their armor worn. */
function reached(game: Game): number {
	return game.room.foes.filter(({ armor, life }) => life < 1000 || armor.condition < 1).length;
}

describe("Needle", () => {
	let line = [
		{ x: 160, y: 110 },
		{ x: 200, y: 100 },
	];

	test("wounds and slows the foe it reaches", () => {
		let game = weaver("needle", { at: line });
		cast(game, "needle");
		run(game, 0.5);
		expect(reached(game)).toBe(1);
		expect(firstFoe(game).slowed).toBeGreaterThan(0);
	});

	test("goes on to the next foe from level 5", () => {
		let game = weaver("needle", { at: line, level: 5 });
		cast(game, "needle");
		run(game, 0.7);
		expect(reached(game)).toBe(2);
	});

	test("leaves three at once from level 10, and one reaches a lone foe far away", () => {
		let game = weaver("needle", { level: 10, at: [{ x: 230, y: 110 }] });
		Object.assign(game.hero, { x: 80, y: 110, facing: "right" });
		cast(game, "needle");
		expect(game.magic.field.bolts).toHaveLength(3);
		run(game, 0.8);
		expect(reached(game)).toBe(1);
	});
});

describe("Web", () => {
	test("waits on the floor and holds whoever steps on it, once", () => {
		let game = weaver("web", { at: [{ x: 60, y: 60 }] });
		let foe = firstFoe(game);
		cast(game, "web");
		let [web] = game.magic.field.zones;
		run(game, 1);
		expect(foe.life).toBe(1000);
		Object.assign(foe, { x: web!.x, y: web!.y });
		game.step(NO_CONTROLS);
		game.step(NO_CONTROLS);
		expect(foe.action).toMatchObject({ kind: "stagger", length: WEB.hold });
		expect(foe.wrapped?.isHeld).toBe(true);
		run(game, WEB.hold + 0.1);
		expect(foe.action.kind).not.toBe("stagger");
		expect(foe.wrapped).toBeUndefined();
		expect(foe.slowed).toBeGreaterThan(0);
	});

	test("holds a boss only for a moment", () => {
		let game = weaver("web", { foes: [{ species: "minotaur", at: { x: 160, y: 110 } }] });
		cast(game, "web");
		run(game, 0.1);
		expect(firstFoe(game).action.kind).toBe("stagger");
		run(game, WEB.brief);
		expect(firstFoe(game).action.kind).not.toBe("stagger");
	});

	test("fades by itself, and later with level 10", () => {
		let lasts = [1, 10].map((level) => {
			let game = weaver("web", { level, at: [{ x: 60, y: 60 }] });
			cast(game, "web");
			run(game, WEB.time + 0.5);
			return game.magic.field.zones.length;
		});
		expect(lasts).toEqual([0, 1]);
	});

	test("grows at level 5 and is three side by side at level 20, which hold a foe once between them", () => {
		let nets = [1, 5, 20].map((level) => {
			let game = weaver("web", { level, at: [{ x: 160, y: 100 }] });
			cast(game, "web");
			let { zones } = game.magic.field;
			run(game, 0.1);
			let [life] = lost(game);
			run(game, 0.6);
			expect(lost(game)[0]).toBe(life);
			return { count: zones.length, radius: zones[0]!.radius };
		});
		expect(nets).toEqual([
			{ count: 1, radius: WEB.radius },
			{ count: 1, radius: WEB.wider },
			{ count: WEB.count, radius: WEB.wider },
		]);
	});
});

describe("Tied Fates", () => {
	let group = [
		{ x: 160, y: 105 },
		{ x: 125, y: 100 },
		{ x: 195, y: 100 },
		{ x: 140, y: 70 },
		{ x: 180, y: 70 },
	];

	/** The foes tied right now. */
	function tied(game: Game): number {
		return game.magic.field.zones.find(({ kind }) => kind === "fates")?.next.size ?? 0;
	}

	test("ties three foes, and five from level 20", () => {
		let counts = [1, 20].map((level) => {
			let game = weaver("tied-fates", { level, at: group });
			cast(game, "tied-fates");
			run(game, 0.05);
			return { reached: reached(game), tied: tied(game) };
		});
		expect(counts).toEqual([
			{ reached: FATES.foes, tied: FATES.foes },
			{ reached: FATES.more, tied: FATES.more },
		]);
	});

	test("passes a share of each wound to the rest, and only once", () => {
		let game = weaver("tied-fates", { at: group });
		let foe = firstFoe(game);
		cast(game, "tied-fates");
		run(game, 0.05);
		let before = lost(game);
		strike(game, foe);
		let wounds = lost(game).map((life, index) => life - before[index]!);
		expect(wounds[0]).toBeGreaterThan(0);
		expect(wounds[1]).toBeCloseTo(wounds[0]! * FATES.share, 1);
		expect(wounds[2]).toBeCloseTo(wounds[0]! * FATES.share, 1);
		expect(wounds.slice(3)).toEqual([0, 0]);
		strike(game, foe);
		expect(lost(game)[1]! - before[1]!).toBeCloseTo(wounds[1]!);
	});

	test("counts what a thread kills as the character's", () => {
		let game = weaver("tied-fates", { at: group.slice(0, 2) });
		let [foe, other] = game.room.foes;
		cast(game, "tied-fates");
		run(game, 0.05);
		other!.life = 0.1;
		let { magic } = game.progress.pending;
		strike(game, foe!);
		expect(run(game, 0.05)).toContain("fell");
		expect(game.room.foes).not.toContain(other);
		expect(game.progress.pending.magic).toBeGreaterThanOrEqual(magic);
	});

	test("ends by itself, and later from level 10", () => {
		let left = [1, 10].map((level) => {
			let game = weaver("tied-fates", { level, at: group });
			cast(game, "tied-fates");
			run(game, FATES.time + 0.2);
			return tied(game);
		});
		expect(left).toEqual([0, FATES.foes]);
	});

	test("slows whoever is tied from level 5", () => {
		let slowed = [1, 5].map((level) => {
			let game = weaver("tied-fates", { level, at: group });
			cast(game, "tied-fates");
			run(game, 4);
			return firstFoe(game).slowed > 0;
		});
		expect(slowed).toEqual([false, true]);
	});

	test("pulls at the rest when one falls, from level 35", () => {
		let pulled = [20, 35].map((level) => {
			let game = weaver("tied-fates", { level, at: group.slice(0, 3) });
			let [foe, other] = game.room.foes;
			cast(game, "tied-fates");
			run(game, 0.6);
			hold(other!);
			game.room.foes = game.room.foes.filter((one) => one !== foe);
			run(game, 0.05);
			return other!.action.kind === "stagger";
		});
		expect(pulled).toEqual([false, true]);
	});

	test("lets go once nobody is left, and does nothing with nobody near", () => {
		let game = weaver("tied-fates", { at: group.slice(0, 2) });
		cast(game, "tied-fates");
		game.room.foes = [];
		run(game, 0.05);
		expect(game.magic.field.zones).toEqual([]);
		let alone = weaver("tied-fates", { at: [{ x: 40, y: 40 }] });
		cast(alone, "tied-fates");
		expect(tied(alone)).toBe(0);
	});
});

describe("Giant Spider", () => {
	/** A spider beside some foes, on its feet already. */
	function called(level: number, at: ReadonlyArray<Vector>): { game: Game; spider: Ally } {
		let game = weaver("giant-spider", { level, at });
		let spider = createAlly("giant-spider", { x: 160, y: 140 }, { level });
		spider.action = { kind: "free", time: 0 };
		game.allies.push(spider);
		return { game, spider };
	}

	let group = [
		{ x: 160, y: 115 },
		{ x: 205, y: 110 },
		{ x: 240, y: 90 },
		{ x: 190, y: 70 },
	];

	test("comes with the spell and stays until it falls", () => {
		let game = weaver("giant-spider", { at: [{ x: 60, y: 40 }] });
		cast(game, "giant-spider");
		run(game, 1);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["giant-spider"]);
	});

	test("wraps a foe and leaps to the next, and to more from level 20", () => {
		let wrapped = [1, 20].map((level) => {
			let { game } = called(level, [...group, { x: 235, y: 135 }]);
			run(game, GIANT_SPIDER.windup + 0.2 * 7);
			return game.room.foes.filter((foe) => foe.wrapped !== undefined).length;
		});
		expect(wrapped).toEqual([2, 4]);
	});

	test("never holds the same foe twice in a row", () => {
		let { game } = called(1, group.slice(0, 1));
		let foe = firstFoe(game);
		let held = 0;
		for (let step = 0; step < 60 * 12; step++) {
			game.step(NO_CONTROLS);
			game.leftAlone = 0;
			if (foe.wrapped?.isHeld === true) held++;
		}
		expect(held / (60 * 12)).toBeLessThan(0.45);
		expect(held).toBeGreaterThan(0);
	});

	test("leaves silk that slows whoever walks over it, from level 35", () => {
		let left = [20, 35].map((level) => {
			let { game } = called(level, group.slice(0, 1));
			run(game, GIANT_SPIDER.windup + 0.4);
			return game.magic.field.zones.filter(({ kind }) => kind === "silk");
		});
		expect(left[0]).toEqual([]);
		expect(left[1]).toHaveLength(1);
		expect(left[1]![0]!.radius).toBe(SILK.radius);
	});
});
