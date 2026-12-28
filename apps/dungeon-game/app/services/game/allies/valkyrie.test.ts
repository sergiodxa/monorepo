/**
 * Tests for the valkyrie of runes, played through the steps of a fight: her thrust and her leap, the rune she
 * writes under a foe, and how she looks after a character who is about to fall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { joinAlly, keepStill } from "../../../test/pack";
import { WOUNDS } from "../balance";

import { bringAllies } from "./company";
import { VALKYRIE } from "./kinds/valkyrie";

/** Where the valkyrie of these tests stands. */
const HERS: Vector = { x: 160, y: 150 };

/** A valkyrie among foes that take any number of hits and stay where they are, awake. */
function meet(places: Vector[], level = 1) {
	let foes = places.map((at) => ({ species: "skeleton", at }) as const);
	let game = createFight(foes, { awake: true });
	keepStill(game);
	return { game, valkyrie: joinAlly(game, "valkyrie", HERS, level) };
}

/** How far a valkyrie is from where she began. */
function movedFrom({ x, y }: Vector): number {
	return Math.hypot(x - HERS.x, y - HERS.y);
}

describe("the spear of the valkyrie", () => {
	test("leaps at a foe that is far, and lands beside it", () => {
		let { game, valkyrie } = meet([{ x: 160, y: 70 }]);
		run(game, 4, { until: () => valkyrie.action.kind === "rest" });
		expect(movedFrom(valkyrie)).toBeGreaterThan(50);
		expect(firstFoe(game).life).toBeLessThan(1000);
	});

	test("thrusts from where she stands at one that is close", () => {
		let { game, valkyrie } = meet([{ x: 160, y: 122 }]);
		let happened = run(game, 4, { until: () => valkyrie.action.kind === "rest" });
		expect(happened).toContain("ally-swing");
		expect(movedFrom(valkyrie)).toBeLessThan(12);
		expect(firstFoe(game).life).toBeLessThan(1000);
	});

	test("stops at the first foe, goes through it from level 5 and leaps again from level 20", () => {
		let line = [
			{ x: 160, y: 92 },
			{ x: 160, y: 72 },
		];
		let reached = [4, 5].map((level) => {
			let { game, valkyrie } = meet(line, level);
			run(game, 4, { until: () => valkyrie.action.kind === "rest" });
			return game.room.foes.filter(({ life }) => life < 1000).length;
		});
		expect(reached).toEqual([1, 2]);
		let leaps = [19, 20].map((level) => {
			let { game, valkyrie } = meet([{ x: 160, y: 72 }], level);
			let happened = run(game, 6, { until: () => valkyrie.action.kind === "rest" });
			return happened.filter((kind) => kind === "ally-swing").length;
		});
		expect(leaps).toEqual([1, 2]);
	});
});

describe("the rune of the valkyrie", () => {
	test("is under the foe she strikes, slows whoever is on it and goes out", () => {
		let { game, valkyrie } = meet([
			{ x: 160, y: 122 },
			{ x: 175, y: 112 },
			{ x: 230, y: 70 },
		]);
		run(game, 4, { until: () => valkyrie.embers.length > 0 });
		expect(valkyrie.embers[0]).toMatchObject({ x: 160, y: 122 });
		run(game, 0.1);
		expect(game.room.foes.map(({ slowed }) => slowed > 0)).toEqual([true, true, false]);
		run(game, VALKYRIE.rune!.every);
		expect(valkyrie.embers[0]?.time ?? 0).toBeLessThan(VALKYRIE.rune!.every);
	});

	test("bursts as it goes out from level 35", () => {
		let bursts = [34, 35].map((level) => {
			let { game, valkyrie } = meet([{ x: 160, y: 122 }], level);
			run(game, 4, { until: () => valkyrie.embers.length > 0 });
			return run(game, VALKYRIE.rune!.lasts + 0.2).includes("ally-slam");
		});
		expect(bursts).toEqual([false, true]);
	});
});

describe("the help of the valkyrie", () => {
	test("leaves her fight for a character one wound from falling, and treats one", () => {
		let { game, valkyrie } = meet([{ x: 60, y: 80 }]);
		game.hero.wounds = WOUNDS - 1;
		let happened = run(game, 6, { until: () => valkyrie.hasRescued });
		expect(happened).toContain("ally-mended");
		expect(game.hero.wounds).toBe(WOUNDS - 2);
		expect(Math.hypot(valkyrie.x - game.hero.x, valkyrie.y - game.hero.y)).toBeLessThan(40);
	});

	test("helps once in each call, and never one who can take more", () => {
		let { game, valkyrie } = meet([{ x: 60, y: 80 }]);
		game.hero.wounds = WOUNDS - 2;
		expect(run(game, 5)).not.toContain("ally-mended");
		game.hero.wounds = WOUNDS - 1;
		run(game, 6, { until: () => valkyrie.hasRescued });
		game.hero.wounds = WOUNDS - 1;
		game.trip = { ...game.trip, healed: [] };
		expect(run(game, 5)).not.toContain("ally-mended");
	});

	test("keeps her help on a floor that already treated a wound", () => {
		let { game, valkyrie } = meet([{ x: 60, y: 80 }]);
		game.hero.wounds = WOUNDS - 1;
		game.trip = { ...game.trip, healed: [game.floor] };
		expect(run(game, 5)).not.toContain("ally-mended");
		expect(valkyrie.hasRescued).toBe(false);
	});
});

describe("the company of the valkyrie", () => {
	test("walks with the character and goes with them to the next room", () => {
		let { game, valkyrie } = meet([]);
		Object.assign(game.hero, { x: 60, y: 100 });
		run(game, 3);
		expect(valkyrie.walked).toBeGreaterThan(40);
		bringAllies(game);
		expect(Math.hypot(valkyrie.x - 60, valkyrie.y - 100)).toBeLessThan(40);
	});
});
