/**
 * Tests for the cyclops of water, played through the steps of a fight: the rocks he throws from afar, his stamp on
 * whoever is close, and what his spell teaches him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";
import { isSoaked } from "../weapons/effects";

import { ALLY_EFFECTS } from "./balance";
import { strikeAlly } from "./hits";
import { CYCLOPS, STAMP } from "./kinds/cyclops";
import { chooseQuarry } from "./state";

/** Where the cyclops of these tests stands. */
const HIS: Vector = { x: 160, y: 145 };

/** A cyclops among foes that take any number of hits and stay where they are, awake. */
function meet(places: Vector[], level = 1) {
	let foes = places.map((at) => ({ species: "skeleton", at }) as const);
	let game = createFight(foes, { awake: true });
	keepStill(game);
	return { game, cyclops: joinAlly(game, "cyclops", HIS, level) };
}

describe("the cyclops", () => {
	test("throws a rock from where he stands at a foe across the room, which stays dry", () => {
		let { cyclops, game } = meet([{ x: 160, y: 66 }]);
		let happened = run(game, 6, { until: () => cyclops.action.kind === "rest" });
		expect(happened).toContain("ally-cast");
		expect(Math.hypot(cyclops.x - HIS.x, cyclops.y - HIS.y)).toBeLessThan(5);
		run(game, 1);
		expect(firstFoe(game).life).toBeLessThan(1000);
		expect(isSoaked(firstFoe(game))).toBe(false);
	});

	test("stamps when somebody is close, and soaks everybody around him", () => {
		let { cyclops, game } = meet([
			{ x: 160, y: 125 },
			{ x: 185, y: 145 },
		]);
		let happened = run(game, 6, { until: () => cyclops.action.kind === "rest" });
		expect(happened).toContain("ally-slam");
		expect(happened).not.toContain("ally-cast");
		expect(game.room.foes.map(isSoaked)).toEqual([true, true]);
	});

	test("draws a foe less than a golem does, and no hit stops his blow", () => {
		let { cyclops, game } = meet([{ x: 160, y: 100 }]);
		let golem = joinAlly(game, "golem", { x: 160, y: 40 });
		expect(chooseQuarry(game, firstFoe(game), game.hero)).toBe(golem);
		run(game, 5, { until: () => cyclops.action.kind === "windup" });
		strikeAlly(game, cyclops, { power: 0.5, direction: { x: 0, y: 1 } });
		expect(cyclops.action.kind).toBe("windup");
	});

	test("soaks with his rocks too from level 5", () => {
		let { game } = meet([{ x: 160, y: 66 }], 5);
		run(game, 6, { until: () => isSoaked(firstFoe(game)) });
		expect(firstFoe(game).soaked).toBeCloseTo(ALLY_EFFECTS.soak, 1);
	});

	test("splashes further from level 20, and throws two rocks from level 35", () => {
		let far = { x: 160 + (STAMP.radius + STAMP.wider!) / 2 + 6, y: 145 };
		for (let [level, isReached] of [
			[19, false],
			[20, true],
		] as const) {
			let { cyclops, game } = meet([{ x: 160, y: 125 }, far], level);
			run(game, 6, { until: () => cyclops.action.kind === "rest" });
			expect(isSoaked(game.room.foes[1]!), `level ${level}`).toBe(isReached);
		}
		for (let [level, rocks] of [
			[34, 1],
			[35, 2],
		] as const) {
			let { cyclops, game } = meet([{ x: 160, y: 60 }], level);
			run(game, 6, { until: () => cyclops.action.kind === "strike" });
			run(game, CYCLOPS.strike / 2);
			expect(game.darts, `level ${level}`).toHaveLength(rocks);
		}
	});
});
