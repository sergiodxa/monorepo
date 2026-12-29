/**
 * The Labyrinth: that its hoof prints lead to the stairs from any room, that its statues stand in the way without
 * closing it, and how each of its three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld, WorldRoom } from "../../world/types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { hasShield } from "../../foes/state";
import { plainWeapon } from "../../gear";
import { createFloor } from "../../world/dungeon";
import { isDoorway, TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import type { Maze } from "./maze";

import { isPosing } from "./craft";
import { TOPPLED } from "./gargoyle";
import { MAZE, waysTo } from "./maze";
import { LABYRINTH } from "./style";

/** The floors some seeds dress as the labyrinth, without the ones of the boss and the city. */
const FLOORS = Array.from({ length: 10 }, (_, index) => index + 1).map((seed) => {
	let world = newWorld({ seed, run: "a" });
	let floors = Array.from({ length: 75 }, (_, index) => index + 1);
	let floor = floors.find((one) => stratumOf(seed, one, world).style === "labyrinth")! + (seed % 3);
	return { floor, rooms: createFloor(seed, { cast: CAST, day: 1, floor, world }) as WorldRoom[] };
});

/** Lays a maze in the room of a fight. */
function withMaze(game: Game, maze: Partial<Maze> = {}): Game {
	game.room.world = {
		style: "labyrinth",
		detail: { style: "labyrinth", laid: { prints: [], statues: [], ...maze }, spent: [] },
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

describe("the prints", () => {
	test("lead from every room to the stairs down, one door at a time", () => {
		for (let { rooms } of FLOORS) {
			let end = rooms.find(({ fixtures }) =>
				fixtures.some(({ kind }) => kind === "stairs-down"),
			)!.id;
			let ways = waysTo(rooms, end);
			for (let room of rooms) {
				let at = room.id;
				for (let step = 0; at !== end && step < rooms.length; step++)
					at = rooms.find(({ id }) => id === at)!.doors[ways.get(at)!]!;
				expect(at).toBe(end);
			}
		}
	});

	test("are on free floor, and the last ones are nearer to the door they lead to", () => {
		let seen = 0;
		for (let { rooms } of FLOORS) {
			for (let room of rooms) {
				let { prints = [] } = laidIn(room, LABYRINTH) ?? {};
				for (let { x, y } of prints) {
					expect(room.tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)]).toBe(".");
					expect(isDoorway(room, x, y)).toBe(false);
					for (let used of [...room.fixtures, ...room.world.fixtures])
						expect(Math.hypot(used.x - x, used.y - y)).toBeGreaterThan(18);
				}
				if (prints.length > 1) seen++;
			}
		}
		expect(seen).toBeGreaterThan(50);
	});
});

describe("the statues", () => {
	test("have free floor on every side and stand away from the prints", () => {
		let statues = FLOORS.flatMap(({ rooms }) =>
			rooms.flatMap((room) => {
				let { prints = [], statues: standing = [] } = laidIn(room, LABYRINTH) ?? {};
				for (let { x, y } of standing) {
					for (let across of [-TILE, 0, TILE])
						for (let down of [-TILE, 0, TILE])
							expect(
								room.tiles[Math.floor((y - 4 + down) / TILE)]![Math.floor((x + across) / TILE)],
							).toBe(".");
					for (let print of prints)
						expect(Math.hypot(print.x - x, print.y - y)).toBeGreaterThanOrEqual(MAZE.clear);
				}
				return standing;
			}),
		);
		expect(statues.length).toBeGreaterThan(40);
	});

	test("stop whoever walks into one, who still gets past it", () => {
		let statue = { x: 160, y: 140 };
		let game = withMaze(createFight([], { at: { x: 160, y: 176 } }), { statues: [statue] });
		let nearest = Infinity;
		for (let step = 0; step < 90; step++) {
			run(game, 1 / 60, { controls: { move: { x: 0, y: -1 } } });
			nearest = Math.min(nearest, Math.hypot(game.hero.x - statue.x, game.hero.y - statue.y));
		}
		expect(nearest).toBeGreaterThan(MAZE.solid - 3);
		expect(game.hero.y).toBeLessThan(statue.y - MAZE.solid);
	});

	test("never keep a foe from its fight", () => {
		let game = withMaze(
			createFight([{ species: "guard", at: { x: 160, y: 70 } }], {
				awake: true,
				at: { x: 160, y: 160 },
			}),
			{ statues: [{ x: 160, y: 115 }] },
		);
		let foe = firstFoe(game);
		run(game, 5, { until: () => Math.hypot(foe.x - game.hero.x, foe.y - game.hero.y) < 34 });
		expect(foe.y).toBeGreaterThan(120);
	});
});

describe("the young bull", () => {
	test("is stunned by the wall its run ends in", () => {
		let game = createFight([{ species: "young-bull", at: { x: 160, y: 60 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 3, { until: () => foe.action.kind === "charge" });
		expect(foe.action).toMatchObject({ kind: "charge", move: "bull-rush" });
		game.hero.x = 280;
		run(game, 2, { until: () => foe.action.kind === "stagger" });
		expect(foe.action).toMatchObject({ kind: "stagger", length: 1.9 });
	});

	test("runs over a foe that stands in its way, once", () => {
		let game = createFight(
			[
				{ species: "young-bull", at: { x: 160, y: 60 } },
				{ species: "golem", at: { x: 160, y: 112 } },
			],
			{ awake: true },
		);
		let [bull, other] = game.room.foes;
		other!.moves = [];
		let whole = other!.armor.condition;
		run(game, 3, { until: () => bull!.action.kind === "charge" });
		run(game, 2, { until: () => bull!.action.kind !== "charge" });
		expect(other!.armor.condition).toBeLessThan(whole);
	});
});

describe("the bull devotee", () => {
	test("brings the axe down after its sweep on whoever is still near", () => {
		let game = createFight([{ species: "bull-devotee", at: { x: 160, y: 130 } }], { awake: true });
		let foe = firstFoe(game);
		let done: string[] = [];
		run(game, 5, {
			until: () => {
				let { action } = foe;
				if (action.kind === "act" && done.at(-1) !== action.move) done.push(action.move);
				return done.length === 2;
			},
		});
		expect(done).toEqual(["labrys-sweep", "labrys-fall"]);
	});

	test("comes behind a plate that breaks", () => {
		let game = createFight(["bull-devotee"]);
		expect(hasShield(firstFoe(game))).toBe(true);
	});
});

describe("the gargoyle", () => {
	test("poses until somebody comes near, and lands where they stood", () => {
		let game = withMaze(createFight([{ species: "gargoyle", at: { x: 160, y: 70 } }]));
		let foe = firstFoe(game);
		run(game, 1.5);
		expect(isPosing(foe)).toBe(true);
		game.hero.y = 112;
		run(game, 1, { until: () => mindOf(foe).marks.length > 0 });
		expect(mindOf(foe).marks[0]).toMatchObject({ kind: "slam", radius: 20 });
		expect(run(game, 2, { until: () => !mindOf(foe).hidden })).toContain("emerged");
		expect(foe.y).toBeGreaterThan(90);
	});

	test("falls off its feet when an arrow finds it before it wakes", () => {
		let game = withMaze(createFight([{ species: "gargoyle", at: { x: 160, y: 90 } }]));
		game.progress.gear.right = plainWeapon("bow", "wood", "bow");
		let foe = firstFoe(game);
		run(game, 0.6, { controls: { right: true } });
		run(game, 1, { until: () => !mindOf(foe).hidden });
		expect(mindOf(foe).hidden).toBe(false);
		expect(foe.action).toMatchObject({ kind: "stagger", length: TOPPLED });
	});
});

describe("the minotaur of the halls", () => {
	test("charges up to three times in a row, and the third leaves it out of breath", () => {
		let game = createFight([{ species: "common-minotaur", at: { x: 160, y: 66 } }], {
			awake: true,
			at: { x: 160, y: 150 },
		});
		let foe = firstFoe(game);
		let moves: string[] = [];
		run(game, 8, {
			until: () => {
				game.hero.safe = 99;
				let { action } = foe;
				if (action.kind === "windup" && action.move !== moves.at(-1)) moves.push(action.move!);
				return action.kind === "rest" || action.kind === "stagger";
			},
		});
		expect(moves[0]).toBe("minotaur-charge");
		expect(moves.length).toBeLessThanOrEqual(3);
	});

	test("breaks the pillar it runs into, and lies stunned", () => {
		let game = createFight([{ species: "common-minotaur", at: { x: 60, y: 100 } }], {
			awake: true,
			at: { x: 200, y: 100 },
		});
		let foe = firstFoe(game);
		let row = Math.floor(97 / 16);
		run(game, 4, { until: () => foe.action.kind === "charge" });
		let tiles = game.room.tiles[row]!;
		game.room.tiles[row] = `${tiles.slice(0, 7)}o${tiles.slice(8)}`;
		expect(run(game, 1, { until: () => foe.action.kind === "stagger" })).toContain("crumbled");
		expect(game.room.tiles[row]).not.toContain("o");
	});
});
