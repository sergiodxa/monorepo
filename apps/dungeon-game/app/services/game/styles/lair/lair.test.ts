/**
 * The Wolf's Lair: where its deep snow goes and what it swallows, and how each of its three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import { furyOf } from "./craft";
import { BLOCKS } from "./ice-giant";
import { LAIR } from "./style";

/** Covers the floor of a fight with deep snow, or leaves it bare. */
function onSnow(game: Game, isDeep: boolean): Game {
	game.room.world = {
		style: "lair",
		detail: {
			style: "lair",
			laid: { rows: game.room.tiles.map((row) => (isDeep ? "x" : ".").repeat(row.length)) },
			spent: [],
		},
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

/** The first floor a seed dresses as the lair. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "lair") return floor;
	throw new Error("Every seed has its lair");
}

describe("the deep snow", () => {
	test("covers free floor only, away from the doors and whatever is used", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let floor = floorOf(seed) + 1;
			let world = newWorld({ seed, run: "a" });
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let snow = laidIn(room, LAIR);
				if (snow === null) continue;
				laid++;
				for (let [y, row] of snow.rows.entries())
					for (let [x, tile] of Array.from(row).entries()) {
						if (tile !== "x") continue;
						expect(room.tiles[y]![x]).toBe(".");
						let at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
						for (let used of [...room.fixtures, ...room.world!.fixtures])
							expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
					}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("lets somebody run up behind a foe that would have heard them", () => {
		let isHeard = (isDeep: boolean) => {
			let fighter = { species: "skeleton", at: { x: 60, y: 165 } } as const;
			let game = onSnow(createFight([fighter], { at: { x: 150, y: 165 } }), isDeep);
			firstFoe(game).facing = "left";
			run(game, 3, {
				controls: { move: { x: -1, y: 0 }, run: true },
				until: () => game.hero.x < 100 || firstFoe(game).action.kind !== "idle",
			});
			return firstFoe(game).action.kind !== "idle";
		};
		expect(isHeard(false)).toBe(true);
		expect(isHeard(true)).toBe(false);
	});
});

describe("the berserker", () => {
	/** How far a berserker walks in half a second, with some life lost. */
	function pace(lost: number): number {
		let game = createFight([{ species: "berserker", at: { x: 160, y: 60 } }], { awake: true });
		let foe = firstFoe(game);
		foe.life -= lost;
		run(game, 0.5);
		return foe.y - 60;
	}

	test("walks faster with a wound", () => {
		expect(pace(1)).toBeGreaterThan(pace(0) * 1.1);
	});

	test("gets furious as others fall near, up to a point, and keeps calm over those far away", () => {
		let near = Array.from({ length: 4 }, (_, index) => ({
			species: "wisp" as const,
			at: { x: 120 + index * 24, y: 80 },
		}));
		let far = { species: "wisp" as const, at: { x: 296, y: 165 } };
		let game = createFight([{ species: "berserker", at: { x: 160, y: 60 } }, far, ...near]);
		let [foe, away, ...others] = game.room.foes;
		let frozen = game.room.foes.slice(1);
		for (let other of frozen) other.moves = [];
		run(game, 0.05);
		wound(game, away!);
		run(game, 0.05);
		expect(furyOf(foe!)).toBe(0);
		for (let [index, other] of others.entries()) {
			wound(game, other);
			run(game, 0.02);
			expect(furyOf(foe!)).toBe(Math.min(3, index + 1));
		}
	});
});

describe("the ice giant", () => {
	/** A giant that has just thrown a block at the character, who has stepped aside. */
	function throwing(): Game {
		let game = createFight([{ species: "ice-giant", at: { x: 60, y: 120 } }], {
			at: { x: 160, y: 120 },
			awake: true,
		});
		run(game, 6, { until: () => (game.room.throws?.length ?? 0) > 0 });
		game.hero.y = 170;
		game.hero.x = 260;
		return game;
	}
	let blocksIn = ({ room }: Game) => room.tiles.join("").replaceAll(/[^o]/g, "").length - 4;

	test("leaves the block it throws standing for a while, and then the floor is as it was", () => {
		let game = throwing();
		let before = [...game.room.tiles];
		run(game, 1);
		expect(blocksIn(game)).toBe(1);
		firstFoe(game).moves = [];
		run(game, BLOCKS.lasts + 0.5);
		expect(game.room.tiles).toEqual(before);
	});

	test("its blocks never stand over anybody nor pile up, and go with it", () => {
		let game = throwing();
		let before = [...game.room.tiles];
		run(game, 14, {
			until: () => {
				let { x, y } = game.hero;
				for (let side of [-5, 5])
					expect(game.room.tiles[Math.floor(y / TILE)]![Math.floor((x + side) / TILE)]).toBe(".");
				expect(blocksIn(game)).toBeLessThanOrEqual(BLOCKS.most);
				return false;
			},
		});
		let foe = firstFoe(game);
		foe.shield = null;
		wound(game, foe);
		expect(game.room.foes).toHaveLength(0);
		expect(game.room.tiles).toEqual(before);
	});
});

describe("the raven", () => {
	/** A flock with the character in the middle of the room. */
	function flock(count: number): Game {
		return createFight(
			Array.from({ length: count }, (_, index) => ({
				species: "raven" as const,
				at: { x: 60 + index * 50, y: 70 },
			})),
			{ awake: true },
		);
	}

	test("the last ones fly off once half of the flock has fallen", () => {
		let game = flock(4);
		wound(game, firstFoe(game));
		run(game, 1.6);
		expect(game.room.foes).toHaveLength(3);
		wound(game, firstFoe(game));
		run(game, 1.6);
		expect(game.room.foes).toHaveLength(0);
	});

	test("one that a mission asks for stays", () => {
		let game = flock(2);
		game.room.foes[1]!.isMission = true;
		wound(game, firstFoe(game));
		run(game, 1.6);
		expect(game.room.foes).toHaveLength(1);
	});
});
