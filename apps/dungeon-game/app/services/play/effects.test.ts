/**
 * What the screen does with the news of the engine: how long the place trembles, and that nothing moves for
 * a player who asked for less motion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { startGame } from "~/app/test/game";

import { Effects } from "./effects";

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
