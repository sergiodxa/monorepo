/**
 * Tests for the white stag, played through the steps of a fight: what it gives the other animals and the
 * character, whom it leaves alone, and what its spell teaches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";

import { ALLY_EFFECTS, ALONE } from "./balance";
import { strikeAlly } from "./hits";
import { ALLIES } from "./kinds/index";
import { powerOfAlly } from "./state";

const AURA = ALLIES.stag.aura!;
const { mana: MANA } = ALLIES.stag.tends!;

/** The mana and the stamina that a character near a stag gets back in some seconds, right after spending both. */
function regained(level: number, x = 160): { mana: number; stamina: number } {
	let game = createFight([]);
	game.magic.rest({ ...game.magicStats, mana: 400 });
	Object.assign(game.magicStats, { mana: 400 });
	joinAlly(game, "stag", { x, y: 140 }, level);
	game.magic.mana = 0;
	game.hero.stamina = 0;
	run(game, 0.5);
	return { mana: game.magic.mana, stamina: game.hero.stamina };
}

describe("the white stag", () => {
	test("strengthens the animals near it and nobody else", () => {
		let game = createFight([]);
		let near = { x: 160, y: 130 };
		let others = (["wolf", "hawk", "bear", "warrior", "golem"] as const).map((kind) =>
			joinAlly(game, kind, near),
		);
		let before = others.map((ally) => powerOfAlly(game, ally));
		let stag = joinAlly(game, "stag", { x: 160, y: 160 });
		let gains = () => others.map((ally, index) => powerOfAlly(game, ally) / before[index]!);
		let { power } = AURA;
		for (let [index, gain] of gains().entries()) expect(gain).toBeCloseTo(index < 3 ? power : 1);
		stag.x += AURA.radius + 10;
		for (let gain of gains()) expect(gain).toBeCloseTo(1);
	});

	test("gives life back to the animals near it, and to nobody else", () => {
		let game = createFight([]);
		let [wolf, warrior] = (["wolf", "warrior"] as const).map((kind) =>
			joinAlly(game, kind, { x: 160, y: 130 }),
		);
		joinAlly(game, "stag", { x: 160, y: 160 });
		for (let ally of [wolf!, warrior!]) ally.life = 0.5;
		run(game, 1);
		expect(wolf!.life).toBeCloseTo(0.5 + AURA.mends, 2);
		expect(warrior!.life).toBeCloseTo(0.5);
	});

	test("heals nobody once the character leaves the fight to them", () => {
		let lasted = (hasStag: boolean) => {
			let game = createFight([{ species: "skeleton", at: { x: 160, y: 90 } }], { awake: true });
			keepStill(game);
			joinAlly(game, "wolf", { x: 160, y: 120 });
			if (hasStag) joinAlly(game, "stag", { x: 160, y: 150 });
			game.leftAlone = ALONE.grace;
			run(game, 30, { until: () => game.allies.every(({ kind }) => kind !== "wolf") });
			return game.leftAlone;
		};
		expect(lasted(true)).toBeCloseTo(lasted(false), 1);
		expect(lasted(true)).toBeLessThan(ALONE.grace + ALONE.lasts + 1);
	});

	test("gives mana back in the middle of a fight, and more from level 5", () => {
		let alone = regained(1, 160 + AURA.radius + 20).mana;
		expect(regained(1).mana - alone).toBeCloseTo(MANA.from * 0.5, 0);
		expect(regained(5).mana - alone).toBeCloseTo(MANA.to * 0.5, 0);
	});

	test("gives stamina back from level 10", () => {
		expect(regained(10).stamina).toBeGreaterThan(regained(9).stamina + 2);
	});

	test("leaves smaller wounds on the animals near it from level 20", () => {
		let left = (level: number) => {
			let game = createFight([]);
			let wolf = joinAlly(game, "wolf", { x: 160, y: 130 });
			joinAlly(game, "stag", { x: 160, y: 160 }, level);
			strikeAlly(game, wolf, { power: 0.5, direction: { x: 0, y: 1 } });
			return 1 - wolf.life;
		};
		expect(left(20)).toBeCloseTo(left(19) * ALLY_EFFECTS.aura.wounds);
	});

	test("slows the foes that come near it from level 35", () => {
		for (let [level, isSlow] of [
			[34, false],
			[35, true],
		] as const) {
			let game = createFight([{ species: "skeleton", at: { x: 160, y: 90 } }], { awake: true });
			keepStill(game);
			joinAlly(game, "stag", { x: 160, y: 90 + AURA.slows - 5 }, level);
			run(game, 0.05);
			expect(firstFoe(game).slowed > 0, `level ${level}`).toBe(isSlow);
		}
	});

	test("stays with the character while a foe is far, and strikes one that comes close or it is sent at", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }], { awake: true });
		keepStill(game);
		let stag = joinAlly(game, "stag", { x: 160, y: 145 });
		run(game, 1);
		expect(stag.target).toBeNull();
		stag.y = 80 + ALLIES.stag.roams! - 5;
		run(game, 0.1);
		expect(stag.target).toBe(firstFoe(game));
		let sent = joinAlly(game, "stag", { x: 160, y: 160 });
		sent.order = { foe: firstFoe(game), spot: { x: 160, y: 80 }, idle: 0 };
		run(game, 0.1);
		expect(sent.target).toBe(firstFoe(game));
	});
});
