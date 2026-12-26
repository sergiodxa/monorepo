/**
 * Tests for the hawk of nature, played through the steps of a fight: how nothing reaches it in the air, how
 * it finds whoever hides, and what its spell teaches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";
import { mindOf } from "../foes/mind";
import { isAwake, isUnseen } from "../foes/state";

import { ALLY_EFFECTS } from "./balance";
import { strikeAlly } from "./hits";
import { ALLIES } from "./kinds/index";

/** A hit that would end any ally. */
const BLOW = { power: 1000, direction: { x: 0, y: 1 } };

/** A hawk and one foe that takes any number of hits and stays where it is. */
function dive(level = 1) {
	let game = createFight(
		[
			{ species: "skeleton", at: { x: 160, y: 95 } },
			{ species: "skeleton", at: { x: 160, y: 78 } },
		],
		{ awake: true },
	);
	keepStill(game);
	return { game, hawk: joinAlly(game, "hawk", { x: 160, y: 150 }, level) };
}

describe("the hawk", () => {
	test("is out of reach in the air, and within it once it comes down to strike", () => {
		let { game, hawk } = dive();
		expect(strikeAlly(game, hawk, BLOW)).toBe(false);
		run(game, 5, { until: () => hawk.action.kind === "windup" });
		expect(strikeAlly(game, hawk, BLOW)).toBe(false);
		run(game, 5, { until: () => hawk.action.kind === "rest" });
		expect(strikeAlly(game, hawk, BLOW)).toBe(true);
		expect(game.allies).toEqual([]);
	});

	test("brings the foes that hide near it into sight without waking them", () => {
		let at = { x: 160, y: 70 };
		for (let [kind, isFound] of [
			["wolf", false],
			["hawk", true],
		] as const) {
			let game = createFight([{ species: "spider", at }], { at: { x: 40, y: 165 } });
			let foe = firstFoe(game);
			foe.facing = "up";
			mindOf(foe).hidden = true;
			joinAlly(game, kind, { x: 160, y: 70 + ALLIES.hawk.finds! - 10 });
			let happened = run(game, 0.02);
			expect(isUnseen(foe), kind).toBe(!isFound);
			expect(happened.includes("emerged"), kind).toBe(isFound);
			expect(isAwake(foe)).toBe(false);
		}
	});

	test("finds nobody from further away", () => {
		let game = createFight([{ species: "spider", at: { x: 60, y: 70 } }], {
			at: { x: 270, y: 165 },
		});
		mindOf(firstFoe(game)).hidden = true;
		joinAlly(game, "hawk", { x: 260, y: 150 });
		run(game, 0.1);
		expect(isUnseen(firstFoe(game))).toBe(true);
	});

	test("goes through everybody on its way from level 5", () => {
		for (let [level, reached] of [
			[4, 1],
			[5, 2],
		] as const) {
			let { game, hawk } = dive(level);
			run(game, 5, { until: () => hawk.action.kind === "rest" });
			let hurt = game.room.foes.filter(({ life }) => life < 1000);
			expect(hurt, `level ${level}`).toHaveLength(reached);
		}
	});

	test("stuns whoever it reaches from level 10", () => {
		for (let [level, isStunned] of [
			[9, false],
			[10, true],
		] as const) {
			let { game, hawk } = dive(level);
			let [foe] = game.room.foes;
			foe!.action = { kind: "rest", time: 0, length: 600 };
			run(game, 5, { until: () => hawk.action.kind === "rest" });
			let { action } = foe!;
			let open = action.kind === "stagger" ? action.length : 0;
			expect(open >= ALLY_EFFECTS.stun, `level ${level}`).toBe(isStunned);
		}
	});

	test("dives twice in a row from level 20", () => {
		for (let [level, dives] of [
			[19, 1],
			[20, 2],
		] as const) {
			let { game, hawk } = dive(level);
			let happened = run(game, 6, { until: () => hawk.action.kind === "rest" });
			expect(happened.filter((kind) => kind === "ally-swing")).toHaveLength(dives);
		}
	});
});
