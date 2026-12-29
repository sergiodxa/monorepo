/**
 * What only the Wild Garden does, played through the steps of the game: briars that rise after their buds open, a scream
 * that brings the room, a vine that drags and a boar that nothing turns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { isHiding } from "../../foes/state";

import type { Briars } from "./briars";

import { briarAt, BRIARS, isOnBriar, layBriars } from "./briars";

/** A line of thorns across the middle of the room. */
const LINE = { from: { x: 136, y: 120 }, to: { x: 184, y: 120 }, late: 0 } as const;

/** The seconds from the first time the thorns are up to the next. */
const RISES = BRIARS.first + 0.1;

/** A room with one briar, the character on it unless they are said to be elsewhere. */
function briarFight(...foes: Parameters<typeof createFight>[0]): Game {
	let game = createFight(foes, { at: { x: 160, y: 120 } });
	let laid: Briars = { lines: [{ ...LINE }] };
	game.room.world = {
		style: "garden",
		detail: { style: "garden", laid, spent: [] },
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

describe("the briars", () => {
	test("open their buds before they rise, and go down again", () => {
		expect(briarAt(LINE, 0).kind).toBe("asleep");
		expect(briarAt(LINE, BRIARS.first - 0.1).kind).toBe("budding");
		expect(briarAt(LINE, RISES).kind).toBe("up");
		expect(briarAt(LINE, BRIARS.first + BRIARS.stays + 0.1).kind).toBe("asleep");
		expect(briarAt(LINE, RISES + BRIARS.every)).toMatchObject({ kind: "up", rise: 1 });
	});

	test("hurt nobody while they are down, and catch whoever stays on them", () => {
		let game = briarFight();
		run(game, BRIARS.first - 0.1);
		expect(game.hero.slowed).toBe(0);
		run(game, 0.3);
		expect(game.hero.slowed).toBeGreaterThan(0);
	});

	test("catch each one once while they are up", () => {
		let game = briarFight({ species: "guard", at: { x: 150, y: 121 } });
		let guard = firstFoe(game);
		game.hero.x = 260;
		run(game, BRIARS.first - 0.05);
		Object.assign(guard, { x: 150, y: 121 });
		run(game, 0.2);
		let { condition } = guard.armor;
		expect(guard.slowed).toBeGreaterThan(0);
		Object.assign(guard, { x: 150, y: 121 });
		run(game, 0.5);
		expect(guard.armor.condition).toBe(condition);
	});

	test("lie between free tiles, the same for the same room", () => {
		let free = Array.from({ length: 14 }, (_, row) => (row === 7 ? "x" : ".").repeat(20));
		let lay = () => layBriars({ free } as never, createRandom(5));
		let laid = lay()!;
		expect(lay()).toEqual(laid);
		expect(laid.lines.some((line) => isOnBriar(line, { x: 160, y: 120 }))).toBe(false);
	});
});

test("the scream of a mandrake brings out whoever was hiding and rouses the room", () => {
	let game = createFight(
		[
			{ species: "mandrake", at: { x: 160, y: 130 } },
			{ species: "spider", at: { x: 40, y: 70 } },
			{ species: "boar", at: { x: 280, y: 70 } },
		],
		{ at: { x: 160, y: 165 } },
	);
	let [, spider, boar] = game.room.foes as [Foe, Foe, Foe];
	run(game, 0.7);
	expect(isHiding(spider)).toBe(true);
	run(game, 0.5);
	expect(isHiding(spider)).toBe(false);
	expect(mindOf(boar).roused).toBeGreaterThan(0);
});

test("a mandrake that is hit hard enough never screams", () => {
	let game = createFight(
		[
			{ species: "mandrake", at: { x: 160, y: 130 } },
			{ species: "spider", at: { x: 40, y: 70 } },
		],
		{ at: { x: 160, y: 165 } },
	);
	let [mandrake, spider] = game.room.foes as [Foe, Foe];
	run(game, 0.4);
	wound(game, mandrake);
	run(game, 1);
	expect(isHiding(spider)).toBe(true);
});

test("a snap-plant drags whoever its vine reaches, and stays where it grew", () => {
	let game = createFight([{ species: "snap-plant", at: { x: 160, y: 80 } }], {
		at: { x: 160, y: 165 },
		awake: true,
	});
	let plant = firstFoe(game);
	mindOf(plant).hidden = false;
	run(game, 3, { until: () => game.hero.y < 140 });
	expect(game.hero.y).toBeLessThan(140);
	game.strikeFoe(plant, { power: 0.01, direction: { x: 1, y: 0 }, effects: { push: 4, stun: 1 } });
	run(game, 1);
	expect(plant).toMatchObject({ x: 160, y: 80 });
});

test("a cactus lets go of thirteen spines, one of them straight ahead, and has none for a while", () => {
	let game = createFight([{ species: "cactus", at: { x: 160, y: 130 } }]);
	run(game, 2, { until: () => game.arrows.length > 0 });
	expect(game.arrows).toHaveLength(13);
	run(game, 1.8);
	expect(firstFoe(game).action.kind).toBe("rest");
});

test("a boar runs on in the line it chose, and lies stunned at the wall", () => {
	let game = createFight([{ species: "boar", at: { x: 70, y: 120 } }], {
		at: { x: 160, y: 120 },
		awake: true,
	});
	let boar = firstFoe(game);
	run(game, 4, { until: () => boar.action.kind === "charge" });
	let from = { x: boar.x, y: boar.y };
	let { aim } = boar.action as { aim: Vector };
	game.hero.y = 165;
	run(game, 2, { until: () => boar.action.kind === "stagger" });
	let along = Math.hypot(boar.x - from.x, boar.y - from.y);
	expect(along).toBeGreaterThan(80);
	let aside = Math.abs((boar.x - from.x) * aim.y - (boar.y - from.y) * aim.x);
	expect(aside).toBeLessThan(6);
	expect(boar.action).toMatchObject({ kind: "stagger" });
});
