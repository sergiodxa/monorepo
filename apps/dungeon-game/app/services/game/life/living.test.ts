/**
 * Foes with a life of their own, played through `step()`: who sleeps only hears, who hunts goes after its food, and what
 * falls in a hunt leaves nothing to whoever only watched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Controls, Foe, FoeSpecies, GameEvent, Vector } from "../types";

import { goDown, readyProgress } from "../../../test/game";
import { FIXED_STEP } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { isAwake } from "../foes/state";

import type { Pastime } from "./state";

import { HUNT } from "./balance";
import { FOOD } from "./chains";
import { live } from "./living";
import { beginHunts } from "./placing";

/** Floor 1 with the character far below and only these foes in the room. */
function roomWith(kinds: ReadonlyArray<readonly [FoeSpecies, Vector]>): {
	foes: Foe[];
	game: Game;
} {
	let game = new Game(3, readyProgress());
	goDown(game);
	let foes = kinds.map(([species, at], id) => createFoe(id + 1, species, at));
	for (let foe of foes) mindOf(foe).hidden = false;
	game.room.foes = foes;
	Object.assign(game.hero, { x: 160, y: 120, facing: "up" });
	game.takeEvents();
	return { foes, game };
}

/** Runs the game with the same buttons held until something is true, and answers what happened. */
function hold(
	game: Game,
	controls: Partial<Controls>,
	{ seconds, until = () => false }: { seconds: number; until?: () => boolean },
): GameEvent[] {
	for (let time = 0; time < seconds && !until(); time += FIXED_STEP) {
		game.step({ ...NO_CONTROLS, ...controls });
	}
	return game.takeEvents();
}

/** Has a foe do something, looking down at the character. */
function keepBusy(foe: Foe, doing: Pastime): void {
	foe.facing = "down";
	mindOf(foe).busy = { doing, time: 0, at: null };
}

describe("asleep or busy", () => {
	test.each(["asleep", "idling"] as const)("one %s does not see who is before it", (doing) => {
		let { foes, game } = roomWith([["skeleton", { x: 160, y: 70 }]]);
		keepBusy(foes[0]!, doing);
		hold(game, {}, { seconds: 2 });
		expect(isAwake(foes[0]!)).toBe(false);
	});

	test("one that sleeps wakes with the noise of a run", () => {
		let { foes, game } = roomWith([["skeleton", { x: 160, y: 60 }]]);
		keepBusy(foes[0]!, "asleep");
		hold(game, { move: { x: 1, y: 0 }, run: true }, { seconds: 0.4 });
		expect(isAwake(foes[0]!)).toBe(true);
	});

	test("one that is busy sees as well as ever", () => {
		let { foes, game } = roomWith([["skeleton", { x: 160, y: 70 }]]);
		keepBusy(foes[0]!, "practicing");
		hold(game, {}, { seconds: 0.1 });
		expect(isAwake(foes[0]!)).toBe(true);
	});
});

describe("a hunt", () => {
	let far = { x: 60, y: 60 };

	test("ends in one tired winner, and leaves nothing to whoever only watched", () => {
		let { foes, game } = roomWith([
			["wolf", far],
			["goblin", { x: 110, y: 60 }],
			["goblin", { x: 100, y: 80 }],
		]);
		Object.assign(game.hero, { x: 290, y: 200, facing: "down" });
		expect(beginHunts(foes)).toBe(true);
		let before = structuredClone(game.progress.growth);
		let loose = game.room.crystals.length;
		let events = hold(game, {}, { seconds: 45, until: () => game.room.foes.length === 1 });

		expect(game.room.foes).toEqual([foes[0]]);
		expect(events.filter(({ kind }) => kind === "eaten")).toHaveLength(2);
		expect(events.some(({ kind }) => kind === "fell")).toBe(false);
		expect(game.progress.growth).toEqual(before);
		expect(game.room.crystals).toHaveLength(loose);
		hold(game, {}, { seconds: 0.1 });
		expect(foes[0]!.stamina).toBeLessThanOrEqual(HUNT.winded);
		expect(mindOf(foes[0]!).busy?.doing).toBe("eating");
	});

	test("ends for everybody once the character is heard", () => {
		let { foes, game } = roomWith([
			["wolf", { x: 130, y: 70 }],
			["goblin", { x: 190, y: 70 }],
		]);
		beginHunts(foes);
		hold(game, { move: { x: 1, y: 0 }, run: true }, { seconds: 0.4 });
		expect(foes.every(isAwake)).toBe(true);
		let life = foes.map((foe) => foe.life);
		hold(game, {}, { seconds: 0.5 });
		expect(foes.map((foe) => foe.life)).toEqual(life);
	});

	let pairs = Object.entries(FOOD).flatMap(([hunter, food]) =>
		food.map((one) => [hunter as FoeSpecies, one] as const),
	);
	test.each(pairs)("of %s after %s comes to an end", (hunter, food) => {
		let { foes, game } = roomWith([
			[hunter, { x: 100, y: 80 }],
			[food, { x: 160, y: 80 }],
		]);
		Object.assign(game.hero, { x: -400, y: -400 });
		beginHunts(foes);
		for (let time = 0; time < HUNT.ends + 1 && mindOf(foes[0]!).hunt !== null; time += FIXED_STEP) {
			for (let foe of game.room.foes) live(game, foe, FIXED_STEP);
		}
		expect(foes.every((foe) => mindOf(foe).hunt === null || foe.life === 0)).toBe(true);
		expect(game.room.foes).toContain(foes[0]);
	});

	test("nobody hunts one of its own kind", () => {
		for (let [hunter, food] of Object.entries(FOOD)) expect(food).not.toContain(hunter);
	});
});
