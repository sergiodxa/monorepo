/**
 * What the screen does with the news of the engine: how long the place trembles, and that nothing moves for
 * a player who asked for less motion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GameEvent } from "~/app/services/game/types";

import { startGame } from "~/app/test/game";

import { Effects, GATHER_TIME } from "./effects";

/** The pixels the screen moves each half second after a guardian appears. */
function tremble({ calm }: { calm: boolean }): number[] {
	let [effects, game] = [new Effects(), startGame(1)];
	effects.calm = calm;
	effects.react([{ kind: "answered", x: 0, y: 0 }]);
	return Array.from({ length: 5 }, () => {
		for (let frame = 0; frame < 30; frame++) effects.step(game, 1 / 60);
		return effects.shake;
	});
}

test("a floor that answers trembles for two seconds and calms down", () => {
	let [first, second, third, fourth, last] = tremble({ calm: false });
	expect(first).toBeGreaterThan(3);
	expect(second).toBeCloseTo(first!);
	expect(third).toBeLessThan(second!);
	expect(fourth).toBeCloseTo(0);
	expect(last).toBe(0);
});

test("nothing trembles for whoever asked for less motion", () => {
	expect(tremble({ calm: true })).toEqual([0, 0, 0, 0, 0]);
});

test("a blow struck between two stops the fight for a moment, unless motion is not wanted", () => {
	for (let calm of [false, true]) {
		let effects = new Effects();
		effects.calm = calm;
		effects.react([{ kind: "team-blow", x: 0, y: 0, who: "adventurer-1" }]);
		expect(effects.freeze > 0).toBe(!calm);
		expect(effects.rings).toHaveLength(2);
		for (let frame = 0; frame < 40; frame++) effects.step(startGame(1), 1 / 60);
		expect(effects.rings).toHaveLength(0);
	}
});

test("what a foe leaves for somebody goes to the character and is gone", () => {
	let [effects, game] = [new Effects(), startGame(1)];
	let goal = { kind: "bring", part: "bone", species: "skeleton", count: 3 } as const;
	let request = { id: "a", from: "neighbor-2", tale: 1, floor: 1, goal, pay: 1 } as const;
	effects.react([{ kind: "gathered", x: 5, y: 6, request, count: 1 }]);
	expect(effects.gathered).toEqual([{ x: 5, y: 6, part: "bone", time: 0 }]);
	for (let frame = 0; frame < GATHER_TIME * 60 + 1; frame++) effects.step(game, 1 / 60);
	expect(effects.gathered).toEqual([]);
});

describe("how long blows stop the fight", () => {
	/** The share of some seconds the fight stands still, with an event every so many frames. */
	function stillFor(kind: GameEvent["kind"], every: number, seconds = 10): number {
		let [effects, game, still] = [new Effects(), startGame(1), 0];
		for (let frame = 0; frame < seconds * 60; frame++) {
			if (frame % every === 0) effects.react([{ kind, x: 0, y: 0 }]);
			let frozen = Math.min(1 / 60, effects.freeze);
			effects.freeze -= frozen;
			still += frozen;
			effects.step(game, 1 / 60);
		}
		return still / seconds;
	}

	test("the first blows of a fight stop it whole, each of them", () => {
		expect(stillFor("hit", 30, 1.5)).toBeCloseTo((0.06 * 3) / 1.5);
	});

	test.each(["hit", "fell", "stopped", "blocked"] as const)(
		"a storm of %s leaves the fight nearly at its whole pace",
		(kind) => {
			expect(stillFor(kind, 4)).toBeLessThan(0.13);
		},
	);

	test("a great blow stops it even in the middle of a storm", () => {
		let effects = new Effects();
		for (let blow = 0; blow < 20; blow++) {
			effects.react([{ kind: "hit", x: 0, y: 0 }]);
			effects.freeze = 0;
		}
		effects.react([{ kind: "hit", x: 0, y: 0 }]);
		expect(effects.freeze).toBe(0);
		effects.react([{ kind: "parried", x: 0, y: 0 }]);
		expect(effects.freeze).toBeCloseTo(0.13);
	});
});
