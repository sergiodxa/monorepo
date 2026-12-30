/**
 * Foes with a life of their own, played through `step()`: who sleeps only hears, and who is busy
 * sees as well as ever.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Controls, Foe, FoeSpecies, Vector } from "../types";

import { goDown, readyProgress } from "../../../test/game";
import { FIXED_STEP } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { createFoe } from "../foes/create";
import { mindOf } from "../foes/mind";
import { isAwake } from "../foes/state";

import type { Pastime } from "./state";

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

/** Runs the game with the same buttons held for some seconds. */
function hold(game: Game, controls: Partial<Controls>, { seconds }: { seconds: number }): void {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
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
