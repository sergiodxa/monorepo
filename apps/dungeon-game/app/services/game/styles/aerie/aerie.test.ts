/**
 * What only the Harpies' Nest does, played through the steps of the game: gusts that take everybody along, a griffin
 * that comes down where its wind left the character and a bear with no back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { isGuarding, isTired } from "../../foes/state";

import type { Lane } from "./gusts";

import { gustAt, GUSTS, isInLane, layLane } from "./gusts";

/** A lane across the middle of the room that blows to the right. */
const LANE: Lane = { along: "x", line: 6, from: 2, to: 17, isBack: false };

/** A room with the lane, the character in it. */
function windyFight(...foes: Parameters<typeof createFight>[0]): Game {
	let game = createFight(foes, { at: { x: 90, y: 112 } });
	game.room.world = {
		style: "aerie",
		detail: { style: "aerie", laid: LANE, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

describe("the gusts", () => {
	test("whistle before they blow", () => {
		expect(gustAt(0).kind).toBe("still");
		expect(gustAt(GUSTS.first - 0.1).kind).toBe("whistling");
		expect(gustAt(GUSTS.first + 0.1).kind).toBe("blowing");
		expect(gustAt(GUSTS.first + GUSTS.blows + 0.1).kind).toBe("still");
	});

	test("take along whoever is in the lane, without a wound", () => {
		let game = windyFight();
		run(game, GUSTS.first - 0.05);
		expect(game.hero.x).toBeCloseTo(90, 0);
		run(game, GUSTS.blows);
		expect(game.hero.x).toBeGreaterThan(200);
		expect(game.hero.wounds).toBe(0);
	});

	test("take the foes along too, those in the air included", () => {
		let game = windyFight(
			{ species: "guard", at: { x: 60, y: 110 } },
			{ species: "harpy", at: { x: 60, y: 112 } },
		);
		game.hero.y = 170;
		run(game, GUSTS.first - 0.05);
		for (let foe of game.room.foes) {
			let action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
			Object.assign(foe, { x: 60, y: 112, action });
		}
		run(game, 1);
		for (let foe of game.room.foes) expect(foe.x).toBeGreaterThan(110);
	});

	test("leave alone whoever is out of the lane", () => {
		let game = windyFight();
		game.hero.y = 60;
		run(game, GUSTS.first + GUSTS.blows);
		expect(game.hero.x).toBe(90);
	});

	test("go over free tiles, the same for the same room", () => {
		let free = Array.from({ length: 14 }, (_, row) => (row % 5 === 0 ? "x" : ".").repeat(20));
		let lay = () => layLane({ free } as never, createRandom(2));
		let lane = lay()!;
		expect(lay()).toEqual(lane);
		expect(isInLane(lane, { x: 160, y: 5 * 16 + 8 })).toBe(false);
	});

	test("find no lane in a room without space", () => {
		let free = Array.from({ length: 14 }, () => "...x".repeat(5));
		let rows = free.map((row, index) => (index % 4 === 0 ? "x".repeat(20) : row));
		expect(layLane({ free: rows } as never, createRandom(2))).toBeNull();
	});
});

test("a griffin blows the character away and comes down on them", () => {
	let game = createFight([{ species: "griffin", at: { x: 160, y: 80 } }], {
		at: { x: 160, y: 110 },
		awake: true,
	});
	let griffin = firstFoe(game);
	let events = run(game, 4, { until: () => griffin.mind?.hidden === true });
	expect(events).toContain("hid");
	expect(game.hero.y).toBeGreaterThan(140);
	run(game, 2, { until: () => griffin.mind?.hidden === false });
	expect(Math.hypot(griffin.x - game.hero.x, griffin.y - game.hero.y)).toBeLessThan(30);
});

test("a feathered bear faces whoever goes around it", () => {
	let game = createFight([{ species: "feathered-bear", at: { x: 160, y: 110 } }], {
		at: { x: 160, y: 165 },
		awake: true,
	});
	let bear = firstFoe(game);
	run(game, 0.1);
	expect(bear.facing).toBe("down");
	Object.assign(game.hero, { x: 230, y: 110 });
	run(game, 0.05);
	expect(bear.facing).toBe("right");
	expect(isGuarding(bear)).toBe(true);
});

test("a harpy gets its breath back after a swoop", () => {
	let game = createFight([{ species: "harpy", at: { x: 160, y: 120 } }], { awake: true });
	let harpy = firstFoe(game);
	run(game, 6, { until: () => harpy.action.kind === "charge" });
	run(game, 1, { until: () => harpy.action.kind === "rest" });
	run(game, 0.05);
	expect(harpy.action).toMatchObject({ kind: "rest" });
	expect(isTired(harpy)).toBe(true);
});
