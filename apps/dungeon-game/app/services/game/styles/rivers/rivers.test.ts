/**
 * The Rivers of Lava: where its cracks open, what a jet does to whoever stands over one, and how each of its three
 * monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";
import type { Laying } from "../style";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { isAshes } from "../../foes/falls";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { laidIn } from "../style";

import type { Cracks } from "./jets";

import { crackAt, JET, layCracks } from "./jets";
import { isInLava } from "./pools";
import { RIVERS } from "./style";

/** The cracks every fight of these tests has: the first under the character. */
const CRACKS: Cracks = {
	at: [
		{ x: 160, y: 156 },
		{ x: 60, y: 90 },
		{ x: 260, y: 90 },
	],
};

/** Dresses the room of a fight in the style, with some ground and its cracks when asked for. */
function dress(game: Game, { cracks = false, ground }: { cracks?: boolean; ground?: string[] }) {
	game.room.world = {
		style: "rivers",
		detail: cracks ? { style: "rivers", laid: CRACKS, spent: [] } : null,
		rules: [],
		ground: ground ?? game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

/** A pool of lava in the middle of the room, four tiles wide and two deep. */
const POOL = Array.from({ length: 12 }, (_, row) =>
	row === 6 || row === 7 ? "........llll........" : ".".repeat(20),
);

describe("the cracks", () => {
	test("open over free floor, apart from each other and from whatever is used", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorWearing("rivers", seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let cracks = laidIn(room, RIVERS);
				if (cracks === null) continue;
				laid++;
				expect(cracks.at.length).toBeGreaterThanOrEqual(JET.least);
				for (let [index, at] of cracks.at.entries()) {
					expect(room.tiles[Math.floor(at.y / TILE)]![Math.floor(at.x / TILE)]).toBe(".");
					expect(isInLava(room, at)).toBe(false);
					for (let used of [
						...room.fixtures,
						...room.world!.fixtures,
						...cracks.at.slice(index + 1),
					])
						expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("are left out of a room where too few fit", () => {
		let free = ["xxxx", "x..x", "xxxx"];
		expect(layCracks({ free } as unknown as Laying, createRandom(1))).toBeNull();
	});

	test("swell before they spit, one after another", () => {
		expect(crackAt(CRACKS, 0, 0)).toEqual({ kind: "quiet" });
		expect(crackAt(CRACKS, 0, JET.first - 0.1)).toMatchObject({ kind: "swelling" });
		expect(crackAt(CRACKS, 0, JET.first + 0.1)).toMatchObject({ kind: "spitting", pass: 0 });
		expect(crackAt(CRACKS, 1, JET.first + 0.1)).not.toMatchObject({ kind: "spitting" });
		expect(crackAt(CRACKS, 0, JET.first + JET.every + 0.1)).toMatchObject({ pass: 1 });
	});

	test("burn whoever stays over one, once for each jet", () => {
		let game = dress(createFight([]), { cracks: true });
		Object.assign(game.hero, { x: 160, y: 158 });
		expect(run(game, JET.first - 0.1)).not.toContain("wounded");
		let kinds = run(game, JET.lasts + 0.2);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
	});

	test("burn a foe that stands over one", () => {
		let game = dress(createFight([{ species: "skeleton", at: { x: 60, y: 92 } }]), {
			cracks: true,
		});
		firstFoe(game).moves = [];
		Object.assign(game.hero, { x: 280, y: 160 });
		let before = firstFoe(game).armor.condition + firstFoe(game).life;
		run(game, JET.first + JET.every, { until: () => (firstFoe(game)?.burning ?? 1) > 0 });
		let foe = firstFoe(game);
		expect(foe === undefined || foe.armor.condition + foe.life < before || foe.burning > 0).toBe(
			true,
		);
	});
});

describe("its monsters", () => {
	test("the ash bird comes out of its ashes whole, once", () => {
		let game = createFight([{ species: "ash-bird", at: { x: 160, y: 70 } }], { awake: true });
		let bird = firstFoe(game);
		wound(game, bird);
		run(game, 0.2);
		expect(isAshes(bird)).toBe(true);
		run(game, 5, { until: () => !isAshes(bird) });
		expect(bird.life).toBeGreaterThan(0);
		wound(game, bird);
		run(game, 0.2);
		expect(game.room.foes).toHaveLength(0);
	});

	test("the ash bird is over once its ashes are struck", () => {
		let game = createFight([{ species: "ash-bird", at: { x: 160, y: 70 } }], { awake: true });
		wound(game, firstFoe(game));
		run(game, 0.5);
		wound(game, firstFoe(game));
		run(game, 0.2);
		expect(game.room.foes).toHaveLength(0);
	});

	test("the magma snail leaves the floor burning behind it", () => {
		let game = createFight([{ species: "magma-snail", at: { x: 60, y: 66 } }], { awake: true });
		let snail = firstFoe(game);
		run(game, 4, { until: () => mindOf(snail).marks.length > 0 });
		expect(mindOf(snail).marks[0]).toMatchObject({ kind: "fire" });
	});

	test("the magma snail is stunned when its spin ends against a wall", () => {
		let game = createFight([{ species: "magma-snail", at: { x: 160, y: 80 } }], { awake: true });
		let snail = firstFoe(game);
		run(game, 4, { until: () => snail.action.kind === "charge" });
		Object.assign(game.hero, { x: 40, y: 60 });
		run(game, 2, { until: () => snail.action.kind === "stagger" });
		expect(snail.action).toMatchObject({ kind: "stagger" });
	});

	test("the lava snake swims under the lava out of reach, and lies on the bank after it leaps", () => {
		let game = createFight([{ species: "lava-snake", at: { x: 160, y: 60 } }], {
			at: { x: 160, y: 150 },
		});
		dress(game, { ground: POOL });
		let snake = firstFoe(game);
		run(game, 0.1);
		expect(isInLava(game.room, snake)).toBe(true);
		expect(mindOf(snake).hidden).toBe(true);
		wound(game, snake);
		expect(game.room.foes).toHaveLength(1);
		run(game, 5, { until: () => snake.action.kind === "rest" });
		expect(snake.action).toMatchObject({ kind: "rest" });
		expect(isInLava(game.room, snake)).toBe(false);
		wound(game, snake);
		run(game, 0.1);
		expect(game.room.foes).toHaveLength(0);
	});

	test("the lava snake crawls back to the lava and goes under it again", () => {
		let game = createFight([{ species: "lava-snake", at: { x: 160, y: 60 } }], {
			at: { x: 160, y: 150 },
		});
		dress(game, { ground: POOL });
		let snake = firstFoe(game);
		run(game, 5, { until: () => snake.action.kind === "rest" });
		Object.assign(game.hero, { x: 30, y: 60 });
		run(game, 8, { until: () => mindOf(snake).hidden });
		expect(isInLava(game.room, snake)).toBe(true);
	});

	test("the lava snake spits at whoever keeps away from the bank", () => {
		let game = createFight([{ species: "lava-snake", at: { x: 160, y: 60 } }], {
			at: { x: 36, y: 118 },
			awake: true,
		});
		dress(game, { ground: POOL });
		expect(run(game, 5, { until: () => game.arrows.length > 0 })).toContain("shot");
	});

	test("the lava snake goes through the cracks to whoever a pillar covers from the lava", () => {
		let game = createFight([{ species: "lava-snake", at: { x: 160, y: 60 } }], {
			at: { x: 104, y: 150 },
			awake: true,
		});
		dress(game, { ground: POOL });
		game.room.tiles = game.room.tiles.map((row, index) =>
			index === 8 ? `${row.slice(0, 5)}oooooo${row.slice(11)}` : row,
		);
		let snake = firstFoe(game);
		run(game, 9, { until: () => mindOf(snake).marks.length > 0 });
		expect(mindOf(snake).marks[0]).toMatchObject({ kind: "fire" });
		run(game, 4, { until: () => snake.action.kind === "rest" });
		expect(isInLava(game.room, snake)).toBe(false);
	});

	test("the lava snake notices whoever walks beside its pool, even behind a pillar", () => {
		let fightAt = (y: number) => {
			let game = createFight([{ species: "lava-snake", at: { x: 160, y: 120 } }], {
				at: { x: 160, y },
			});
			dress(game, { ground: POOL });
			game.room.tiles = game.room.tiles.map((row, index) =>
				index === 8 ? `${row.slice(0, 5)}oooooooooo${row.slice(15)}` : row,
			);
			let snake = firstFoe(game);
			mindOf(snake).hidden = true;
			run(game, 1);
			return snake.action.kind;
		};
		expect(fightAt(152)).not.toBe("idle");
		expect(fightAt(172)).toBe("idle");
	});

	test.each([
		{
			corner: "below",
			from: { x: 168, y: 100 },
			to: { x: 222, y: 100 },
			stone: [9, 12],
			lava: [[10, 6]],
		},
		{
			corner: "beside",
			from: { x: 159, y: 96 },
			to: { x: 204, y: 87 },
			stone: [8, 10],
			lava: [
				[9, 6],
				[10, 5],
			],
		},
	])("the lava snake leaps out of the lava $corner a pillar", ({ from, lava, stone, to }) => {
		let game = createFight([{ species: "lava-snake", at: from }], { at: to });
		let ground = POOL.map((_, index) =>
			Array.from({ length: 20 }, (_tile, column) =>
				lava.some(([x, y]) => x === column && y === index) ? "l" : ".",
			).join(""),
		);
		dress(game, { ground });
		let [start = 0, end = 0] = stone;
		game.room.tiles = game.room.tiles
			.map((row) => row.replaceAll("o", "."))
			.map((row, index) =>
				index === 5 ? row.slice(0, start) + "o".repeat(end - start) + row.slice(end) : row,
			);
		let snake = firstFoe(game);
		mindOf(snake).hidden = true;
		run(game, 8, { until: () => snake.x > 180 });
		expect(snake.x).toBeGreaterThan(180);
	});

	test("the lava snake goes through the cracks of the floor where there is no lava", () => {
		let game = createFight([{ species: "lava-snake", at: { x: 60, y: 70 } }], { awake: true });
		dress(game, {});
		mindOf(firstFoe(game)).hidden = false;
		run(game, 5, { until: () => mindOf(firstFoe(game)).marks.length > 0 });
		expect(mindOf(firstFoe(game)).marks[0]).toMatchObject({ kind: "fire" });
	});
});
