/**
 * The spells of portals played with the buttons of the game: the blink, the places that change, the two doors
 * and the messenger, with nobody ever left where they could not have walked to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../../../test/foes";
import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Foe, Vector } from "../../../types";
import type { SpellZone } from "../../field";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { WINGED_MESSENGER } from "../../../allies/kinds/winged-messenger";
import { createAlly, isInHiding } from "../../../allies/state";
import { NO_CONTROLS } from "../../../engine";
import { isBlocked } from "../../../movement";
import { SPELLBOOK } from "../../spells";

import { ARRIVES, BLINK, DOORS, SWAP } from "./balance";
import { endsOf } from "./craft";

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
	hero?: Vector;
}

/** Somebody who knows a spell, looking up at foes that stand still and take any number of hits. */
function traveler(spell: SpellId, { at = [], foes, hero, level = 1 }: Setting = {}): Game {
	let game = createFight(foes ?? at.map(() => "skeleton" as const), {
		awake: true,
		floor: 1,
		...(hero === undefined ? {} : { at: hero }),
	});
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

/** Which foes have been hurt or had their armor worn. */
function reached(game: Game): boolean[] {
	return game.room.foes.map(({ armor, life }) => life < 1000 || armor.condition < 1);
}

/** Where somebody stands, with nothing else of them. */
function spotOf({ x, y }: Vector): Vector {
	return { x, y };
}

/** Puts a row of tiles across the room, in place of the free ones. */
function wall(game: Game, row: number, tile: string): void {
	game.room.tiles = game.room.tiles.map((line, index) =>
		index === row ? line.replaceAll(".", tile) : line,
	);
}

describe("Blink", () => {
	test("takes the character ahead and wounds whoever is crossed", () => {
		let game = traveler("blink", {
			at: [
				{ x: 160, y: 135 },
				{ x: 60, y: 135 },
			],
		});
		cast(game, "blink");
		expect(game.hero.y).toBeCloseTo(165 - BLINK.reach, 0);
		expect(reached(game)).toEqual([true, false]);
	});

	test("nothing hits the character for an instant as they come out", () => {
		let game = traveler("blink");
		cast(game, "blink");
		expect(game.hero.safe).toBeGreaterThan(ARRIVES / 2);
		run(game, ARRIVES + 0.1);
		expect(game.hero.safe).toBe(0);
	});

	test("goes further from level 5", () => {
		let ends = [1, 5].map((level) => {
			let game = traveler("blink", { level });
			cast(game, "blink");
			return game.hero.y;
		});
		expect(ends[0]! - ends[1]!).toBeGreaterThan(20);
	});

	test("wounds whoever is near where it ends, from level 10", () => {
		let hurt = [5, 10].map((level) => {
			let game = traveler("blink", { level, at: [{ x: 184, y: 66 }] });
			cast(game, "blink");
			return reached(game)[0];
		});
		expect(hurt).toEqual([false, true]);
	});

	test.each(["#", "o"])("stops before what is solid (%s), however thin it is", (tile) => {
		let game = traveler("blink", { level: 5 });
		wall(game, 7, tile);
		cast(game, "blink");
		expect(game.hero.y).toBeGreaterThan(8 * 16);
		expect(isBlocked(game, game.hero)).toBe(false);
	});

	test("stays in the room, away from its doors", () => {
		let game = traveler("blink", { level: 5, hero: { x: 160, y: 80 } });
		cast(game, "blink");
		expect(isBlocked(game, game.hero)).toBe(false);
		expect(game.hero.y).toBeLessThanOrEqual(80);
	});
});

describe("Swap", () => {
	test("changes places with the foe and leaves it dazed", () => {
		let game = traveler("swap", { at: [{ x: 160, y: 80 }] });
		let foe = firstFoe(game);
		cast(game, "swap");
		expect(spotOf(game.hero)).toEqual({ x: 160, y: 80 });
		expect(foe.x).toBeCloseTo(160);
		expect(Math.abs(foe.y - 165)).toBeLessThan(3);
		expect(foe.action).toMatchObject({ kind: "stagger", length: SWAP.daze });
		expect(reached(game)).toEqual([true]);
	});

	test("nobody moves when one of them could not have walked there", () => {
		let game = traveler("swap", { at: [{ x: 160, y: 80 }] });
		wall(game, 7, "#");
		let foe = firstFoe(game);
		cast(game, "swap");
		expect(spotOf(game.hero)).toEqual({ x: 160, y: 165 });
		expect(spotOf(foe)).toEqual({ x: 160, y: 80 });
	});

	test("a boss stays in its place and is dazed for less", () => {
		let game = traveler("swap", { foes: ["minotaur"], at: [{ x: 160, y: 80 }] });
		let boss = firstFoe(game);
		cast(game, "swap");
		expect(spotOf(boss)).toEqual({ x: 160, y: 80 });
		expect(spotOf(game.hero)).toEqual({ x: 160, y: 165 });
		if (boss.action.kind === "stagger") expect(boss.action.length).toBeLessThanOrEqual(SWAP.brief);
	});

	test("wounds those near where the foe ends from level 5, and dazes them from level 20", () => {
		let around = [1, 5, 20].map((level) => {
			let at = [
				{ x: 160, y: 80 },
				{ x: 160, y: 185 },
			];
			let game = traveler("swap", { level, at });
			cast(game, "swap");
			let { action } = game.room.foes[1]!;
			let length = action.kind === "stagger" ? action.length : 0;
			return { isHurt: reached(game)[1], isDazed: length >= SWAP.dazes };
		});
		expect(around).toEqual([
			{ isHurt: false, isDazed: false },
			{ isHurt: true, isDazed: false },
			{ isHurt: true, isDazed: true },
		]);
	});

	test("the foe is dazed for longer from level 10", () => {
		let game = traveler("swap", { level: 10, at: [{ x: 160, y: 80 }] });
		cast(game, "swap");
		expect(firstFoe(game).action).toMatchObject({ kind: "stagger", length: SWAP.longer });
	});
});

describe("Two Doors", () => {
	/** The doors that are open, and their two ends. */
	function opened(game: Game): { zone: SpellZone; ends: [Vector, Vector] } {
		let zone = game.magic.field.zones.find(({ kind }) => kind === "doors")!;
		return { zone, ends: endsOf(zone) };
	}

	test("opens one by the character and another ahead, both on free ground", () => {
		let game = traveler("two-doors");
		cast(game, "two-doors");
		let { ends } = opened(game);
		expect(Math.hypot(ends[0].x - ends[1].x, ends[0].y - ends[1].y)).toBeGreaterThanOrEqual(
			DOORS.apart,
		);
		for (let end of ends) expect(isBlocked(game, end)).toBe(false);
	});

	test("takes the character to the other, who has to step out to go back", () => {
		let game = traveler("two-doors");
		cast(game, "two-doors");
		let { ends } = opened(game);
		Object.assign(game.hero, ends[0]);
		game.step(NO_CONTROLS);
		expect(Math.hypot(game.hero.x - ends[1].x, game.hero.y - ends[1].y)).toBeLessThan(1);
		run(game, 0.5);
		expect(Math.hypot(game.hero.x - ends[1].x, game.hero.y - ends[1].y)).toBeLessThan(1);
		Object.assign(game.hero, { x: 40, y: 165 });
		game.step(NO_CONTROLS);
		Object.assign(game.hero, ends[1]);
		game.step(NO_CONTROLS);
		expect(Math.hypot(game.hero.x - ends[0].x, game.hero.y - ends[0].y)).toBeLessThan(1);
	});

	test("takes allies, and shots on their way", () => {
		let game = traveler("two-doors");
		let ally = createAlly("wolf", { x: 40, y: 100 }, { level: 1 });
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
		cast(game, "two-doors");
		let { ends } = opened(game);
		Object.assign(ally, ends[0]);
		let velocity = { x: 0, y: -100 };
		let arrow = { x: ends[0].x, y: ends[0].y, velocity, power: 1, returned: false };
		game.arrows.push(arrow);
		game.step(NO_CONTROLS);
		expect(Math.hypot(ally.x - ends[1].x, ally.y - ends[1].y)).toBeLessThan(6);
		expect(Math.hypot(arrow.x - ends[1].x, arrow.y - ends[1].y)).toBeLessThan(8);
		expect(arrow.velocity).toEqual(velocity);
	});

	test("a foe comes out of the other hurt and dazed, and slowed from level 5", () => {
		let slowed = [1, 5].map((level) => {
			let game = traveler("two-doors", { level, at: [{ x: 40, y: 70 }] });
			let foe = firstFoe(game);
			cast(game, "two-doors");
			let { ends } = opened(game);
			Object.assign(foe, ends[1]);
			game.step(NO_CONTROLS);
			expect(Math.hypot(foe.x - ends[0].x, foe.y - ends[0].y)).toBeLessThan(3);
			expect(foe.action).toMatchObject({ kind: "stagger", length: DOORS.daze });
			expect(reached(game)).toEqual([true]);
			return foe.slowed > 0;
		});
		expect(slowed).toEqual([false, true]);
	});

	test("a boss is hurt and stays where it is", () => {
		let game = traveler("two-doors", { foes: ["minotaur"], at: [{ x: 40, y: 70 }] });
		let boss = firstFoe(game);
		cast(game, "two-doors");
		let { ends } = opened(game);
		Object.assign(boss, ends[1]);
		game.step(NO_CONTROLS);
		expect(Math.hypot(boss.x - ends[1].x, boss.y - ends[1].y)).toBeLessThan(6);
		expect(reached(game)).toEqual([true]);
	});

	test("both open on the side of a wall the character is on", () => {
		let game = traveler("two-doors");
		wall(game, 7, "#");
		cast(game, "two-doors");
		for (let { y } of opened(game).ends) expect(y).toBeGreaterThan(8 * 16);
	});

	test("there is only one pair, and it shuts by itself", () => {
		let game = traveler("two-doors");
		cast(game, "two-doors");
		game.magic.rest({ ...game.magicStats, mana: 400 });
		cast(game, "two-doors");
		expect(game.magic.field.zones.filter(({ kind }) => kind === "doors")).toHaveLength(1);
		run(game, DOORS.time + 0.2);
		expect(game.magic.field.zones).toEqual([]);
	});

	test("pulls in the foes nearby from level 35, and never a boss", () => {
		let pulled = (["skeleton", "minotaur"] as const).map((species) =>
			[20, 35].map((level) => {
				let game = traveler("two-doors", { level, foes: [species], at: [{ x: 40, y: 70 }] });
				let foe = firstFoe(game);
				cast(game, "two-doors");
				let { ends } = opened(game);
				Object.assign(foe, { x: ends[1].x + 36, y: ends[1].y });
				hold(foe);
				run(game, 0.2);
				return Math.abs(foe.x - ends[1].x) < 34;
			}),
		);
		expect(pulled).toEqual([
			[false, true],
			[false, false],
		]);
	});
});

describe("Winged Messenger", () => {
	/** A messenger beside some foes, on its feet already. */
	function called(level: number, at: ReadonlyArray<Vector>): { game: Game; messenger: Ally } {
		let game = traveler("winged-messenger", { level, at });
		let messenger = createAlly("winged-messenger", { x: 160, y: 140 }, { level });
		messenger.action = { kind: "free", time: 0 };
		game.allies.push(messenger);
		return { game, messenger };
	}

	let group = [
		{ x: 90, y: 75 },
		{ x: 130, y: 110 },
		{ x: 170, y: 75 },
		{ x: 200, y: 115 },
		{ x: 235, y: 80 },
		{ x: 265, y: 120 },
	];

	test("comes with the spell", () => {
		let game = traveler("winged-messenger", { at: [{ x: 60, y: 60 }] });
		cast(game, "winged-messenger");
		run(game, 1);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["winged-messenger"]);
	});

	test("strikes one foe after another and is gone, and more of them from level 20", () => {
		let struck = [1, 20].map((level) => {
			let { game, messenger } = called(level, group);
			run(game, 6, { until: () => messenger.action.kind === "rest" });
			let count = messenger.leapt.length;
			run(game, 0.3);
			expect(isInHiding(messenger)).toBe(true);
			return count;
		});
		let { from, to } = WINGED_MESSENGER.stalks!.visits!;
		expect(struck).toEqual([from, to]);
	});
});
