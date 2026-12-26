/**
 * Tests for the bear of nature, played through the steps of a fight: how it draws the foes and stands their
 * blows, and what its spell teaches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";

import { ALLY_EFFECTS } from "./balance";
import { strikeAlly } from "./hits";
import { createAlly, chooseQuarry, wholeOfAlly } from "./state";

/** A bear among foes that take any number of hits and stay where they are, awake. */
function maul(level = 1, places: Vector[] = [{ x: 160, y: 110 }]) {
	let foes = places.map((at) => ({ species: "skeleton", at }) as const);
	let game = createFight(foes, { awake: true });
	keepStill(game);
	return { game, bear: joinAlly(game, "bear", { x: 160, y: 135 }, level) };
}

describe("the bear", () => {
	test("calls a foe from further than the character and the wolf are", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 100 } }], { awake: true });
		let foe = firstFoe(game);
		joinAlly(game, "wolf", { x: 160, y: 145 });
		let bear = joinAlly(game, "bear", { x: 160, y: 40 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(bear);
	});

	test("goes on with its blow when it is hit from any side", () => {
		let { bear, game } = maul();
		run(game, 5, { until: () => bear.action.kind === "windup" });
		expect(strikeAlly(game, bear, { power: 1, direction: { x: 0, y: -1 } })).toBe(true);
		expect(bear.action.kind).toBe("windup");
	});

	test("has more life than the other animals, and more from level 5", () => {
		let { game } = maul();
		let whole = (kind: "bear" | "hawk" | "wolf", level: number) =>
			wholeOfAlly(game, createAlly(kind, { x: 0, y: 0 }, { level }));
		expect(whole("bear", 1)).toBeGreaterThan(whole("wolf", 1) * 2.5);
		expect(whole("bear", 1)).toBeGreaterThan(whole("hawk", 1) * 2.5);
		expect(whole("bear", 5)).toBeGreaterThan(whole("bear", 4) * 1.2);
	});

	test("stuns whoever it hits from level 20", () => {
		for (let [level, isStunned] of [
			[19, false],
			[20, true],
		] as const) {
			let { bear, game } = maul(level);
			firstFoe(game).action = { kind: "rest", time: 0, length: 600 };
			run(game, 5, { until: () => bear.action.kind === "rest" });
			let { action } = firstFoe(game);
			let open = action.kind === "stagger" ? action.length : 0;
			expect(open >= ALLY_EFFECTS.stun, `level ${level}`).toBe(isStunned);
		}
	});

	test("shakes the ground and reaches whoever is behind it from level 35", () => {
		for (let [level, reached] of [
			[34, 1],
			[35, 2],
		] as const) {
			let { bear, game } = maul(level, [
				{ x: 160, y: 110 },
				{ x: 160, y: 165 },
			]);
			let happened = run(game, 5, { until: () => bear.action.kind === "rest" });
			let hurt = game.room.foes.filter(({ life }) => life < 1000);
			expect(hurt, `level ${level}`).toHaveLength(reached);
			expect(happened.includes("ally-slam")).toBe(reached === 2);
		}
	});
});
