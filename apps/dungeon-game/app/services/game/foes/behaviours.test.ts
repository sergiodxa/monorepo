/**
 * The ways of fighting that monsters of several styles share: coming out of a wall or from under the floor, a thing
 * thrown that can be hit back, a drag, an answer to a careless blow, and what some do instead of falling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { isWall, TILE } from "../floor";

import type { DiveMove, Move, PoiseMove, SweepMove, ThrowMove } from "./moves";

import { isAshes } from "./falls";
import { mindOf } from "./mind";

/** What every attack of these tests costs and where it is used from. */
const EASY = { windup: 0.4, rest: 1, cost: 10, range: { from: 0, to: 400 } } as const;

const LOB: ThrowMove = {
	...EASY,
	id: "lob",
	kind: "throw",
	flies: 0.6,
	fuse: 0.8,
	height: 30,
	radius: 24,
};

const SWEEP: SweepMove = { ...EASY, id: "answer", kind: "sweep", reach: 34, arc: 1, time: 0.2 };

/** A fight against one foe with the attacks a test gives it. */
function against(moves: ReadonlyArray<Move>, at: Vector, hero?: Vector): { game: Game; foe: Foe } {
	let game = createFight([{ species: "skeleton", at }], {
		awake: true,
		...(hero === undefined ? {} : { at: hero }),
	});
	let foe = firstFoe(game);
	foe.moves = moves;
	return { game, foe };
}

describe("a dive", () => {
	let dive: DiveMove = {
		...EASY,
		id: "dive",
		kind: "dive",
		mark: "rubble",
		time: 1.2,
		radius: 0,
		blind: true,
	};

	test("out of a wall comes beside the character, against the stone, and hurts nobody", () => {
		let { foe, game } = against([{ ...dive, at: "wall" }], { x: 60, y: 70 }, { x: 40, y: 150 });
		run(game, 3, { until: () => mindOf(foe).hidden });
		expect(run(game, 3, { until: () => !mindOf(foe).hidden })).toContain("emerged");
		let sides = [
			[0, -TILE],
			[0, TILE],
			[-TILE, 0],
			[TILE, 0],
		];
		expect(sides.some(([x, y]) => isWall(game.room, foe.x + x!, foe.y + y!))).toBe(true);
		expect(Math.hypot(foe.x - game.hero.x, foe.y - game.hero.y)).toBeLessThan(40);
		expect(game.hero.wounds).toBe(0);
	});

	test("under the floor goes no faster than it digs, and its mark stays over it", () => {
		let { foe, game } = against(
			[{ ...dive, travels: 60, radius: 16 }],
			{ x: 40, y: 70 },
			{ x: 280, y: 150 },
		);
		run(game, 3, { until: () => mindOf(foe).hidden });
		let from = { x: foe.x, y: foe.y };
		run(game, 0.5);
		let gone = Math.hypot(foe.x - from.x, foe.y - from.y);
		expect(gone).toBeGreaterThan(20);
		expect(gone).toBeLessThanOrEqual(60 * 0.52);
		run(game, 3, { until: () => !mindOf(foe).hidden });
		expect(isWall(game.room, foe.x, foe.y)).toBe(false);
	});

	test("keeps one that waits on the ceiling out of sight until its mark lands", () => {
		let game = createFight([{ species: "eel", at: { x: 160, y: 130 } }]);
		let foe = firstFoe(game);
		foe.moves = [{ ...dive, radius: 16 }];
		run(game, 1, { until: () => mindOf(foe).marks.length > 0 });
		expect(mindOf(foe).hidden).toBe(true);
		expect(run(game, 2, { until: () => !mindOf(foe).hidden })).toContain("emerged");
	});
});

describe("something thrown", () => {
	test("lands where the character stood, and bursts there when its fuse is over", () => {
		let { game } = against([LOB], { x: 160, y: 90 });
		run(game, 2, { until: () => (game.room.throws?.length ?? 0) > 0 });
		expect(game.room.throws![0]!.to).toEqual({ x: 160, y: 165 });
		run(game, 1);
		expect(game.hero.wounds + game.hero.safe).toBe(0);
		expect(run(game, 1, { until: () => game.room.throws!.length === 0 })).toContain("burst");
	});

	test("goes back at whoever threw it when a blow reaches it, and hurts only them", () => {
		let { foe, game } = against([LOB], { x: 160, y: 90 });
		foe.life = 5;
		foe.armor.protection = 0;
		run(game, 3, { until: () => (game.room.throws?.[0]?.time ?? 0) > 0.7 });
		run(game, 0.3, { controls: { right: true }, until: () => game.room.throws![0]!.turned });
		expect(game.room.throws![0]!.turned).toBe(true);
		run(game, 2, { until: () => game.room.throws!.length === 0 });
		expect(foe.life).toBeLessThan(5);
		expect(game.hero.wounds).toBe(0);
	});

	test("that comes back leaves its owner with only the attacks of an empty hand until it does", () => {
		let trident: ThrowMove = {
			...EASY,
			id: "trident",
			kind: "throw",
			flies: 1,
			radius: 8,
			comes: true,
			hands: "full",
		};
		let slap: SweepMove = { ...SWEEP, id: "slap", range: { from: 0, to: 34 }, hands: "empty" };
		let { foe, game } = against([trident, slap], { x: 160, y: 70 }, { x: 250, y: 165 });
		run(game, 2, { until: () => (game.room.throws?.length ?? 0) > 0 });
		Object.assign(game.hero, { x: 40, y: 165 });
		run(game, 0.4);
		expect(foe.action.kind).not.toBe("windup");
		run(game, 4, { until: () => game.room.throws!.length === 0 });
		expect(game.room.throws).toHaveLength(0);
	});
});

test("a hit that drags takes the character to whoever landed it, and a block does not let it", () => {
	let pull: SweepMove = { ...SWEEP, id: "tongue", reach: 80, effects: { drag: 40 } };
	let distances = [false, true].map((left) => {
		let { foe, game } = against([pull], { x: 160, y: 100 });
		run(game, 1.6, { controls: { left } });
		return Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y);
	});
	expect(distances[0]).toBeLessThan(distances[1]! - 15);
});

describe("one that waits for a careless blow", () => {
	let poise: PoiseMove = { ...EASY, id: "poise", kind: "poise", time: 2, answer: "answer" };

	test("stops it from the front and answers at once", () => {
		let { foe, game } = against([poise, { ...SWEEP, follow: true }], { x: 160, y: 140 });
		run(game, 2, { until: () => foe.action.kind === "act" });
		foe.facing = "down";
		let before = foe.life;
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 } });
		expect(foe.life).toBe(before);
		expect(foe.action).toMatchObject({ kind: "windup", move: "answer" });
	});

	test("is open from behind", () => {
		let { foe, game } = against([poise, { ...SWEEP, follow: true }], { x: 160, y: 140 });
		run(game, 2, { until: () => foe.action.kind === "act" });
		foe.facing = "up";
		wound(game, foe);
		expect(game.room.foes).toHaveLength(0);
	});
});

describe("one that outlives its first fall", () => {
	test("splits into small ones, which fall for good", () => {
		let { foe, game } = against([SWEEP], { x: 160, y: 90 });
		foe.falls = { kind: "split", into: 2, unless: "fire" };
		wound(game, foe);
		expect(game.room.foes.map(({ isSmall }) => isSmall)).toEqual([true, true]);
		for (let small of game.room.foes.slice()) wound(game, small);
		expect(game.room.foes).toHaveLength(0);
	});

	test("falls whole to the damage that finishes it", () => {
		let { foe, game } = against([SWEEP], { x: 160, y: 90 });
		foe.falls = { kind: "split", into: 2, unless: "slash" };
		wound(game, foe);
		expect(game.room.foes).toHaveLength(0);
	});

	test("rises whole from its ashes, once", () => {
		let { foe, game } = against([SWEEP], { x: 60, y: 70 });
		foe.falls = { kind: "rise", after: 2 };
		wound(game, foe);
		expect(isAshes(foe)).toBe(true);
		run(game, 2.2);
		expect(isAshes(foe)).toBe(false);
		expect(foe.life).toBe(1);
		wound(game, foe);
		expect(game.room.foes).toHaveLength(0);
	});

	test("stays down when its ashes are struck", () => {
		let { foe, game } = against([SWEEP], { x: 60, y: 70 });
		foe.falls = { kind: "rise", after: 2 };
		wound(game, foe);
		game.strikeFoe(foe, { power: 0.1, direction: { x: 0, y: -1 } });
		expect(game.room.foes).toHaveLength(0);
	});
});

describe("a run", () => {
	test("reaches somebody who stands still past the corner of a pillar", () => {
		let stuck: string[] = [];
		for (let x = 120; x <= 200; x += 5) {
			for (let hero of [138, 182]) {
				let game = createFight([{ species: "wolf", at: { x, y: 70 } }], {
					awake: true,
					at: { x: hero, y: 122 },
				});
				game.room.tiles = game.room.tiles.map((row, index) => {
					if (index < 3 || index > 10) return row;
					return index === 6 ? "#........oo........#" : "#..................#";
				});
				let kinds = run(game, 14);
				let isReached = kinds.some((kind) => ["wounded", "stopped", "blocked"].includes(kind));
				if (!isReached) stuck.push(`${x} to ${hero}`);
			}
		}
		expect(stuck).toEqual([]);
	});
});
