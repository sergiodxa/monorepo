/**
 * The City of Bronze: where its belts run and whom they carry, and how each of its three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { isTired } from "../../foes/state";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import type { Belts } from "./belts";

import { RHYTHM } from "./automaton";
import { BELT, beltAt } from "./belts";
import { BRONZE } from "./style";

/** The belt every fight of these tests has: along the row the character stands on, toward the right. */
const BELTS: Belts = { belts: [{ along: "x", line: 9, from: 3, to: 14, way: 1 }] };

/** Lays the belt in the room of a fight, with the character on it. */
function withBelt(game: Game): Game {
	game.room.world = {
		style: "bronze",
		detail: { style: "bronze", laid: BELTS, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	Object.assign(game.hero, { x: 100, y: 9.5 * TILE + 3 });
	return game;
}

/** The first floor a seed dresses as the style. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "bronze") return floor;
	throw new Error("Every seed has its city");
}

describe("the belts", () => {
	test("run over free floor, away from whatever is used, and two go opposite ways", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorOf(seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let laying = laidIn(room, BRONZE);
				if (laying === null) continue;
				laid++;
				let [first, second] = laying.belts;
				if (second !== undefined) expect(second.way).toBe(-first!.way);
				for (let { along, from, line, to } of laying.belts) {
					expect(to - from + 1).toBeGreaterThanOrEqual(BELT.least);
					for (let tile = from; tile <= to; tile++) {
						let [x, y] = along === "x" ? [tile, line] : [line, tile];
						expect(room.tiles[y]![x]).toBe(".");
						let at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
						for (let used of [...room.fixtures, ...room.world!.fixtures])
							expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(20);
					}
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("are found under a point", () => {
		expect(beltAt(BELTS, { x: 3 * TILE + 1, y: 9 * TILE + 1 })).toBe(BELTS.belts[0]);
		expect(beltAt(BELTS, { x: 3 * TILE - 1, y: 9 * TILE + 1 })).toBeNull();
		expect(beltAt(BELTS, { x: 3 * TILE + 1, y: 10 * TILE + 1 })).toBeNull();
	});

	test("carry the character, and leave them at their end", () => {
		let game = withBelt(createFight([]));
		run(game, 1);
		expect(game.hero.x).toBeCloseTo(100 + BELT.speed, 0);
		run(game, 9);
		expect(game.hero.x).toBeGreaterThanOrEqual(15 * TILE);
		expect(game.hero.x).toBeLessThan(15 * TILE + 2);
	});

	test("carry a foe on foot but none that flies", () => {
		for (let [species, isCarried] of [
			["skeleton", true],
			["bronze-owl", false],
		] as const) {
			let game = withBelt(createFight([{ species, at: { x: 80, y: 9.5 * TILE + 3 } }]));
			Object.assign(game.hero, { x: 290, y: 60 });
			firstFoe(game).facing = "down";
			run(game, 0.5);
			expect(firstFoe(game).x > 85, species).toBe(isCarried);
		}
	});
});

describe("its monsters", () => {
	test("the automaton gives its three blows in order, though nobody is there, and then stops", () => {
		let game = createFight([{ species: "automaton", at: { x: 160, y: 130 } }], { awake: true });
		let automaton = firstFoe(game);
		let blows: string[] = [];
		run(game, 9, {
			until: () => {
				let { action } = automaton;
				if (action.kind === "windup" && blows.at(-1) !== action.move) {
					blows.push(action.move ?? "");
					Object.assign(game.hero, { x: 40, y: 60 });
				}
				return isTired(automaton);
			},
		});
		expect(blows).toEqual([...RHYTHM]);
		expect(isTired(automaton)).toBe(true);
	});

	test("the key on the automaton's back stops it when it is struck as it winds itself up", () => {
		let lengths = [-1, 1].map((way) => {
			let game = createFight([{ species: "automaton", at: { x: 160, y: 100 } }], { awake: true });
			let automaton = firstFoe(game);
			automaton.action = { kind: "rest", time: 0, length: Infinity };
			automaton.stamina = 0;
			automaton.facing = "down";
			automaton.shield = null;
			automaton.life = 99;
			game.strikeFoe(automaton, { power: 3, direction: { x: 0, y: way } });
			let { action } = firstFoe(game);
			return action.kind === "stagger" ? action.length : 0;
		});
		expect(lengths[1]).toBeGreaterThan(lengths[0]!);
	});

	test("two hounds take a side each before they leap", () => {
		let game = createFight(
			[
				{ species: "bronze-hound", at: { x: 140, y: 60 } },
				{ species: "bronze-hound", at: { x: 180, y: 60 } },
			],
			{ awake: true, at: { x: 160, y: 120 } },
		);
		let [one, other] = game.room.foes;
		run(game, 5, { until: () => one!.action.kind === "windup" || other!.action.kind === "windup" });
		let { hero } = game;
		let [a, b] = [one!, other!].map(({ x, y }) => {
			let far = Math.hypot(x - hero.x, y - hero.y);
			return { x: (x - hero.x) / far, y: (y - hero.y) / far };
		});
		expect(a!.x * b!.x + a!.y * b!.y).toBeLessThan(-0.3);
	});

	test("the owl's light rouses the others while the character stands in it, and not once they leave", () => {
		let game = createFight(
			[
				{ species: "bronze-owl", at: { x: 160, y: 66 } },
				{ species: "skeleton", at: { x: 40, y: 60 } },
			],
			{ awake: true },
		);
		let [owl, mate] = game.room.foes;
		mate!.moves = [];
		run(game, 6, { until: () => mindOf(owl!).marks.length > 0 });
		run(game, 0.2);
		expect(mindOf(mate!).roused).toBeGreaterThan(0);
		let light = mindOf(owl!).marks[0]!;
		run(game, 1, {
			until: () => {
				Object.assign(game.hero, { x: light.x > 160 ? 40 : 280, y: 150 });
				return mindOf(mate!).roused === 0;
			},
		});
		expect(mindOf(mate!).roused).toBe(0);
		expect(game.hero.wounds).toBe(0);
	});

	test("the owl's light goes out when it is struck", () => {
		let game = createFight(
			[
				{ species: "bronze-owl", at: { x: 160, y: 66 } },
				{ species: "skeleton", at: { x: 40, y: 60 } },
			],
			{ awake: true },
		);
		let [owl] = game.room.foes;
		run(game, 6, { until: () => mindOf(owl!).marks.length > 0 });
		owl!.life = 99;
		game.strikeFoe(owl!, { power: 5, direction: { x: 0, y: -1 } });
		run(game, 0.1);
		expect(mindOf(owl!).marks).toHaveLength(0);
	});
});
