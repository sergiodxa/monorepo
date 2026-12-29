/**
 * The nest of the Hydra: where its poisoned pools lie, whom they poison, and how each of its three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { outlive } from "../../foes/falls";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { isEmptyHanded } from "../../foes/throws";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { laidIn } from "../style";

import type { Pools } from "./pools";

import { isPoisoned, POOLS } from "./pools";
import { REEF } from "./style";

/** A pool of four tiles in the room of the fights, around (160, 120). */
const POOL: Pools = {
	tiles: [
		{ column: 9, row: 7 },
		{ column: 10, row: 7 },
		{ column: 9, row: 6 },
		{ column: 10, row: 6 },
	],
};

/** Puts the pool in the room of a fight. */
function withPool(game: Game): Game {
	game.room.world = {
		style: "reef",
		detail: { style: "reef", laid: POOL, spent: [] },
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

describe("the pools", () => {
	test("lie on free and dry floor, small enough to walk around", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let floor = floorWearing("reef", seed) + 1;
			let world = newWorld({ seed, run: "a" });
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let pools = laidIn(room, REEF);
				if (pools === null) continue;
				laid++;
				expect(pools.tiles.length).toBeLessThanOrEqual(POOLS.many * POOLS.most);
				for (let { column, row } of pools.tiles) {
					expect(room.tiles[row]![column]).toBe(".");
					expect(room.world!.ground[row]![column]).toBe(".");
					let at = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
					for (let used of [...room.fixtures, ...room.world!.fixtures])
						expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("poison the character for as long as they stand there and a moment more, and never wound", () => {
		let game = withPool(createFight([], { at: { x: 160, y: 112 } }));
		let kinds = run(game, 1);
		expect(kinds).toContain("spores");
		expect(game.hero.poisoned).toBeGreaterThan(POOLS.poison - 0.1);
		expect(game.hero.wounds).toBe(0);
		game.hero.y = 165;
		run(game, POOLS.poison + 0.1);
		expect(game.hero.poisoned).toBe(0);
	});

	test("take the life of a foe that is lured in, and let the ones of the nest be", () => {
		let at = { x: 160, y: 112 };
		for (let species of ["skeleton", "hydra-spawn", "triton"] as const) {
			let game = withPool(createFight([{ species, at }], { awake: true }));
			game.hero.safe = 99;
			let foe = firstFoe(game);
			let { life } = foe;
			run(game, 1, {
				until: () => {
					if (!isPoisoned(POOL, foe)) Object.assign(foe, at);
					return false;
				},
			});
			if (species === "skeleton") expect(foe.life).toBeLessThan(life);
			else expect(foe.life).toBe(life);
		}
	});

	test("leave a foe that waits asleep as it was", () => {
		let game = withPool(createFight([{ species: "skeleton", at: { x: 160, y: 112 } }]));
		Object.assign(game.hero, { x: 40, y: 170 });
		let foe = firstFoe(game);
		foe.facing = "up";
		run(game, 1);
		expect(foe.poisoned).toBe(0);
	});
});

describe("its monsters", () => {
	test("a hydra spawn comes apart into two small ones, once, unless fire ends it", () => {
		let game = createFight([{ species: "hydra-spawn", at: { x: 160, y: 90 } }], { awake: true });
		let foe = firstFoe(game);
		outlive(game, foe, "slash");
		let small = game.room.foes.filter((one) => one.isSmall === true);
		expect(small).toHaveLength(2);
		outlive(game, small[0]!, "slash");
		expect(game.room.foes.filter((one) => one.isSmall === true)).toHaveLength(2);
		let burnt = createFight([{ species: "hydra-spawn", at: { x: 160, y: 90 } }], { awake: true });
		outlive(burnt, firstFoe(burnt), "fire");
		expect(burnt.room.foes).toHaveLength(1);
	});

	test("a pufferfish shoots its spines all around, after swelling for a good while", () => {
		let game = createFight([{ species: "puffer", at: { x: 160, y: 120 } }], { awake: true });
		run(game, 4, { until: () => firstFoe(game).action.kind === "windup" });
		let swells = 0;
		run(game, 2, {
			until: () => {
				swells++;
				return game.arrows.length > 0;
			},
		});
		expect(swells / 60).toBeGreaterThan(0.75);
		let ways = game.arrows.map(({ velocity }) => Math.atan2(velocity.y, velocity.x));
		let sorted = [...ways].sort((one, other) => one - other);
		let gaps = sorted.map((way, index) =>
			index === 0 ? way + Math.PI * 2 - sorted.at(-1)! : way - sorted[index - 1]!,
		);
		for (let gap of gaps) expect(gap).toBeCloseTo((Math.PI * 2) / game.arrows.length, 5);
	});

	test("a triton throws its trident, only slaps while it is gone, and catches it", () => {
		let game = createFight([{ species: "triton", at: { x: 160, y: 80 } }], { awake: true });
		let foe = firstFoe(game);
		game.hero.safe = 99;
		run(game, 4, { until: () => isEmptyHanded(game.room, foe) });
		expect(game.room.throws).toHaveLength(1);
		let moves = new Set<string>();
		run(game, 4, {
			until: () => {
				Object.assign(game.hero, { x: foe.x, y: Math.min(172, foe.y + 20) });
				if (foe.action.kind === "windup" && isEmptyHanded(game.room, foe))
					moves.add(foe.action.move!);
				return !isEmptyHanded(game.room, foe);
			},
		});
		expect(isEmptyHanded(game.room, foe)).toBe(false);
		expect([...moves].filter((move) => move !== "tail-slap")).toEqual([]);
	});
});

describe("the hydra of the nest", () => {
	/** The bites of the first volley of a hydra that has lost some heads to fire. */
	function volleyAfter(burns: number): string[] {
		let game = createFight([{ species: "common-hydra", at: { x: 160, y: 80 } }], {
			awake: true,
			at: { x: 160, y: 130 },
		});
		let foe = firstFoe(game);
		for (let index = 0; index < burns; index++) {
			game.strikeFoe(foe, { power: 0.01, direction: { x: 0, y: -1 }, damage: "fire" });
			run(game, 1.1, { until: () => foe.action.kind === "windup" });
		}
		expect(mindOf(foe).phase).toBe(Math.min(2, burns));
		foe.action = { kind: "hunt", time: 0 };
		let bites: string[] = [];
		run(game, 6, {
			until: () => {
				game.hero.safe = 99;
				let { action } = foe;
				if (action.kind === "windup" && action.move !== bites.at(-1)) bites.push(action.move!);
				return action.kind === "rest";
			},
		});
		return bites;
	}

	test("bites once with each head it has, and fire takes them until one is left", () => {
		expect(volleyAfter(0)).toEqual(["hydra-left", "hydra-right", "hydra-middle"]);
		expect(volleyAfter(1)).toEqual(["hydra-right", "hydra-middle"]);
		expect(volleyAfter(2)).toEqual(["hydra-middle"]);
	});
});
