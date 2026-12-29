/**
 * The Oni Mountain, played through the steps of the game: its drums and what each of its monsters does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Vector } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { powerOf, speedOf } from "../../foes/state";
import { createFloor } from "../../world/dungeon";
import { newWorld } from "../../world/memory";
import { laidIn } from "../style";

import type { Drums } from "./war-drum";

import { hungerOf, isCopy, MOUNTAIN_CRAFT } from "./craft";
import { RAGE } from "./oni";
import { MOUNTAIN } from "./style";
import { beatsOf, DRUMS } from "./war-drum";
import { HUNGER } from "./wendigo";

/** Stands a drum in the room of a fight. */
function standIn(game: Game, at: Vector): Drums {
	let laid: Drums = { things: [at] };
	game.room.world = {
		style: "mountain",
		detail: { style: "mountain", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return laid;
}

/** The distance between two points. */
function between(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

describe("the war drums", () => {
	test("stand in most rooms of the mountain, one in each", () => {
		let world = newWorld({ seed: 5, run: "a" });
		let floor = floorWearing("mountain", 5);
		let laid = createFloor(5, { cast: CAST, floor, world }).flatMap((room) => {
			let drums = laidIn(room, MOUNTAIN);
			return drums === null ? [] : [drums.things.length];
		});
		expect(laid.length).toBeGreaterThan(2);
		expect(new Set(laid)).toEqual(new Set([1]));
	});

	test("throw back and stun an enemy when the character strikes them", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 90 } }], {
			at: { x: 160, y: 146 },
		});
		let drum = { x: 160, y: 126 };
		let laid = standIn(game, drum);
		let skeleton = firstFoe(game);
		skeleton.armor.protection = 0;
		run(game, 0.5, { controls: { right: true } });
		expect(beatsOf(laid).size).toBe(1);
		let before = between(skeleton, drum);
		let events = run(game, 1.2);
		expect(events.length).toBeGreaterThan(0);
		expect(between(skeleton, drum)).toBeGreaterThan(before - 2);
	});

	test("throw back whoever stands near, whoever strikes them, and never after a warning too short", () => {
		let game = createFight([], { at: { x: 160, y: 150 } });
		let drum = { x: 160, y: 126 };
		let laid = standIn(game, drum);
		MOUNTAIN_CRAFT.touch!(
			game,
			{ laid, spent: [] },
			{ covers: () => true, damage: undefined, isFoe: true },
		);
		let before = between(game.hero, drum);
		run(game, DRUMS.shakes - 0.05);
		expect(between(game.hero, drum)).toBeCloseTo(before, 1);
		run(game, 0.8);
		expect(between(game.hero, drum)).toBeGreaterThan(before + 12);
	});

	test("reach nobody past the end of their ring, and rest before they sound again", () => {
		let game = createFight([], { at: { x: 40, y: 165 } });
		let laid = standIn(game, { x: 160, y: 100 });
		let strike = () =>
			MOUNTAIN_CRAFT.touch!(
				game,
				{ laid, spent: [] },
				{ covers: () => true, damage: undefined, isFoe: false },
			);
		strike();
		let beat = beatsOf(laid).get(0);
		run(game, 2);
		strike();
		expect(beatsOf(laid).get(0)).toBe(beat);
		expect(game.hero.armor.condition).toBe(1);
		run(game, DRUMS.again);
		expect(beatsOf(laid).size).toBe(0);
	});

	test("are too solid to walk through", () => {
		let game = createFight([], { at: { x: 160, y: 150 } });
		let drum = { x: 160, y: 120 };
		standIn(game, drum);
		run(game, 1.5, {
			controls: { move: { x: 0, y: -1 } },
			until: () => between(game.hero, drum) < DRUMS.solid - 2.5,
		});
		expect(between(game.hero, drum)).toBeGreaterThan(DRUMS.solid - 2.5);
	});
});

describe("an oni", () => {
	test("turns red when badly hurt, hits harder and rests longer", () => {
		let game = createFight([{ species: "oni", at: { x: 60, y: 70 } }]);
		let oni = firstFoe(game);
		let [calm, rest] = [powerOf(oni), restOf(game)];
		oni.shield = 0;
		wound(game, oni);
		run(game, 0.05);
		expect(mindOf(oni).phase).toBe(1);
		expect(powerOf(oni)).toBeCloseTo(calm * RAGE.harder, 5);
		expect(restOf(game)).toBeGreaterThan(rest * 1.25);
	});

	test("lands from its jump where its mark was", () => {
		let game = createFight([{ species: "oni", at: { x: 160, y: 75 } }], { awake: true });
		let oni = firstFoe(game);
		let isJumping = () => oni.action.kind === "windup" && oni.action.move === "oni-leap";
		run(game, 12, {
			until: () => {
				game.hero.safe = 1;
				return isJumping();
			},
		});
		expect(isJumping()).toBe(true);
		let mark = mindOf(oni).marks[0]!;
		run(game, 2, { until: () => !isJumping() });
		expect(between(oni, mark)).toBeLessThan(20);
	});
});

/** The seconds the first foe of a fight takes to get over a rest of one second. */
function restOf(game: Game): number {
	let foe = firstFoe(game);
	foe.action = { kind: "rest", time: 0, length: 1 };
	let { action } = foe;
	let time = 0;
	for (; time < 4 && foe.action === action; time += 1 / 60) run(game, 1 / 61);
	return time;
}

test("a werewolf howls and goes wild when badly hurt, and only then pounces", () => {
	let game = createFight([{ species: "werewolf", at: { x: 160, y: 80 } }], { awake: true });
	let wolf = firstFoe(game);
	let moves = new Set<string | undefined>();
	let watch = () => {
		game.hero.safe = 1;
		if (wolf.action.kind === "windup") moves.add(wolf.action.move);
		return false;
	};
	run(game, 10, { until: watch });
	expect(moves.has("werewolf-claw")).toBe(true);
	expect(moves.has("werewolf-pounce")).toBe(false);
	let calm = speedOf(wolf);
	wound(game, wolf);
	let events = run(game, 3, { until: watch });
	expect(events).toContain("called");
	expect(mindOf(wolf).phase).toBe(1);
	run(game, 5, { until: watch });
	expect(speedOf(wolf)).toBeGreaterThan(calm);
	run(game, 14, {
		until: () => {
			game.hero.x = wolf.x < 160 ? 250 : 70;
			return watch();
		},
	});
	expect(moves.has("werewolf-pounce")).toBe(true);
});

describe("a wendigo", () => {
	test("grows while nobody hits it, and a hit calms it", () => {
		let game = createFight([{ species: "wendigo", at: { x: 160, y: 80 } }], { awake: true });
		let wendigo = firstFoe(game);
		let slow = speedOf(wendigo);
		run(game, HUNGER.grows + 1, {
			until: () => {
				game.hero.safe = 1;
				return false;
			},
		});
		expect(hungerOf(wendigo)).toBe(1);
		expect(speedOf(wendigo)).toBeCloseTo(slow * HUNGER.faster, 1);
		expect(MOUNTAIN_CRAFT.monsters!.wendigo!.grows!(wendigo)).toBeCloseTo(HUNGER.larger, 5);
		wound(game, wendigo);
		run(game, 0.05);
		expect(hungerOf(wendigo)).toBeLessThan(0.05);
	});

	test("stays as it is while it has noticed nobody", () => {
		let game = createFight([{ species: "wendigo", at: { x: 40, y: 60 } }], {
			at: { x: 285, y: 170 },
		});
		let wendigo = firstFoe(game);
		run(game, 5, {
			until: () => {
				wendigo.action = { kind: "idle", time: 0 };
				return false;
			},
		});
		expect(hungerOf(wendigo)).toBeLessThan(0.01);
	});
});

describe("a two-tailed cat", () => {
	/** A cat with somebody close to it. */
	function closeUp(): Game {
		return createFight([{ species: "two-tailed-cat", at: { x: 160, y: 110 } }], {
			awake: true,
			at: { x: 160, y: 140 },
		});
	}

	test("leaves a copy that one hit undoes, and stays whole itself", () => {
		let game = closeUp();
		let cat = firstFoe(game);
		run(game, 1, { controls: { right: true }, until: () => game.room.foes.length > 1 });
		expect(game.room.foes.map(isCopy)).toEqual([false, true]);
		let copy = game.room.foes[1]!;
		expect(between(copy, cat)).toBeGreaterThan(20);
		expect(copy.isSpawned).toBe(true);
		game.strikeFoe(copy, { power: 0.5, direction: { x: 0, y: -1 }, damage: "slash" });
		expect(game.room.foes).toEqual([cat]);
	});

	test("has one copy at a time, however often somebody strikes at it", () => {
		let game = closeUp();
		let cat = firstFoe(game);
		let copies = new Set<object>();
		run(game, 25, {
			controls: { right: true },
			until: () => {
				Object.assign(game.hero, { safe: 1, stamina: 100, x: cat.x, y: cat.y + 24 });
				cat.life = 1;
				let now = game.room.foes.filter(isCopy);
				for (let copy of now) copies.add(copy);
				expect(now.length).toBeLessThanOrEqual(1);
				return false;
			},
		});
		expect(copies.size).toBeLessThanOrEqual(3);
	});
});
