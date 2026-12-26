/**
 * Tests for the wolf of nature, played through the steps of a fight: whom it chases, how it leaps, and what
 * its spell teaches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";

import type { Ally } from "./state";

import { ALLIES } from "./kinds/index";

/** A wolf and one foe that takes any number of hits and stays where it is, awake. */
function hunt(level = 1, at: Vector = { x: 160, y: 90 }) {
	let game = createFight([{ species: "skeleton", at }], { awake: true });
	keepStill(game);
	let wolf = joinAlly(game, "wolf", { x: 160, y: 140 }, level);
	return { game, foe: firstFoe(game), wolf };
}

describe("the wolf", () => {
	test("leaves the foe beside the character for the one that stays away", () => {
		let near = { x: 200, y: 150 };
		let far = { x: 70, y: 80 };
		let chosen = (kind: Ally["kind"]) => {
			let game = createFight(
				[
					{ species: "skeleton", at: near },
					{ species: "skeleton", at: far },
				],
				{ awake: true },
			);
			keepStill(game);
			let ally = joinAlly(game, kind, { x: 160, y: 140 });
			run(game, 0.1);
			return game.room.foes.indexOf(ally.target!);
		};
		expect(chosen("warrior")).toBe(0);
		expect(chosen("wolf")).toBe(1);
	});

	test("is faster than every skeleton", () => {
		for (let kind of ["warrior", "archer", "mage"] as const) {
			expect(ALLIES.wolf.speed).toBeGreaterThan(ALLIES[kind].speed * 1.4);
		}
	});

	test("leaps at its prey from out of reach of a sword, and hits it once", () => {
		let { foe, game, wolf } = hunt();
		run(game, 5, { until: () => wolf.action.kind === "strike" });
		let from = { x: wolf.x, y: wolf.y };
		expect(Math.hypot(from.x - foe.x, from.y - foe.y)).toBeGreaterThan(20);
		let happened = run(game, 5, { until: () => wolf.action.kind === "rest" });
		expect(Math.hypot(wolf.x - from.x, wolf.y - from.y)).toBeGreaterThan(8);
		expect(happened.filter((kind) => kind === "ally-swing")).toHaveLength(0);
		expect(foe.life).toBeLessThan(1000);
	});

	test("slows its prey from level 5", () => {
		for (let [level, isSlow] of [
			[4, false],
			[5, true],
		] as const) {
			let { foe, game, wolf } = hunt(level);
			run(game, 5, { until: () => wolf.action.kind === "rest" });
			expect(foe.slowed > 0, `level ${level}`).toBe(isSlow);
		}
	});

	test("leaps twice in a row from level 10", () => {
		for (let [level, leaps] of [
			[9, 1],
			[10, 2],
		] as const) {
			let { game, wolf } = hunt(level);
			let happened = run(game, 6, { until: () => wolf.action.kind === "rest" });
			expect(happened.filter((kind) => kind === "ally-swing")).toHaveLength(leaps);
		}
	});
});
