/**
 * The rooms made by hand: any of their doors can open, everything in them is reached, a fight goes on in them, and
 * the floor around them is the one the seed always made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test, vi } from "vitest";

import { readyProgress } from "~/app/test/game";

import type { Side } from "../types";

import { Game, NO_CONTROLS } from "../engine";
import { createFoe } from "../foes/create";

import type { HandmadeId } from "./handmade";
import type { WorldProgress, WorldRoom } from "./types";

import { createFloor } from "./dungeon";
import { doorAt, isSolid, SIDES, spanOf, stepOutOfRock, TILE } from "./geometry";
import {
	chooseHandmade,
	HANDMADE_IDS,
	HANDMADE_OF,
	HANDMADE_PLANS,
	rebuildAs,
	tilesOfPlan,
} from "./handmade";
import { newWorld } from "./memory";
import { isSound } from "./shapes";
import { isCity, isThreshold } from "./strata";

/** The choice can be taken away from a floor, to see what it moved. */
vi.mock("./handmade", { spy: true });

/** Every set of doors a room can have. */
const DOORS = Array.from({ length: 15 }, (_, index) =>
	Object.fromEntries(
		SIDES.filter((_side, at) => ((index + 1) >> at) % 2 === 1).map((side) => [side, 1]),
	),
) as Partial<Record<Side, number>>[];

/** A floor of a playthrough with this memory. */
function build(seed: number, floor: number, world: WorldProgress, day = 1): WorldRoom[] {
	return createFloor(seed, { day, floor, world }) as WorldRoom[];
}

/** The floors of some playthroughs down into the Abyss, a few of each. */
const FLOORS = [1, 2, 3, 4].flatMap((seed) => {
	let world = newWorld({ seed, run: "handmade" });
	return Array.from({ length: 27 }, (_, index) => index * 3 + (seed % 3) + 1)
		.filter((floor) => !isCity(floor) && !isThreshold(floor))
		.map((floor) => ({ floor, rooms: build(seed, floor, world), seed, world }));
});

/** Every room made by hand of those floors. */
const MADE = FLOORS.flatMap(({ rooms, ...where }) =>
	rooms.filter(({ world }) => world.handmade !== undefined).map((room) => ({ ...where, room })),
);

/** The tiles of a room that can be walked to from one of its doors, by their place along the rows. */
function reachedIn(tiles: ReadonlyArray<string>, side: Side): Set<number> {
	let columns = tiles[0]!.length;
	let { x, y } = doorAt({ tiles }, side);
	let reached = new Set([Math.floor(y / TILE) * columns + Math.floor(x / TILE)]);
	for (let at of reached) {
		for (let [across, down] of [
			[0, 1],
			[0, -1],
			[1, 0],
			[-1, 0],
		] as const) {
			let [column, row] = [(at % columns) + across, Math.floor(at / columns) + down];
			if (tiles[row]?.[column] === ".") reached.add(row * columns + column);
		}
	}
	return reached;
}

describe("the plans of the rooms made by hand", () => {
	test.each(HANDMADE_IDS)("the %s is as large as a room, with its middle open", (id) => {
		let { ground = [], tiles } = HANDMADE_PLANS[id];

		expect([tiles.length, ...tiles.map(({ length }) => length)]).toEqual([8, ...Array(8).fill(18)]);
		expect(ground.map(({ length }) => length)).toEqual(ground.map(() => 18));
		expect(tiles.slice(3, 5).map((row) => row.slice(8, 10))).toEqual(["..", ".."]);
	});

	test.each(HANDMADE_IDS)("every way of the %s is two tiles wide, whatever doors it has", (id) => {
		for (let doors of DOORS) {
			let tiles = tilesOfPlan(id, doors);
			let rock = tiles.map((row) => row.replaceAll("x", "."));
			let floor = tiles.join("").replaceAll(/[^.]/g, "").length;

			expect(isSound(rock)).toBe(true);
			for (let side of Object.keys(doors) as Side[]) {
				expect(reachedIn(tiles, side).size, `${id} ${side}`).toBe(floor);
			}
			for (let [y, row] of tiles.entries()) {
				for (let [x, sign] of Array.from(row).entries()) {
					if (sign !== ".") continue;
					let isWide = [0, -1].some((down) =>
						[0, -1].some((across) =>
							[0, 1].every((one) =>
								[0, 1].every((two) => tiles[y + down + one]?.[x + across + two] === "."),
							),
						),
					);
					expect(isWide, `${id} at ${x} ${y}`).toBe(true);
				}
			}
		}
	});

	test("every style has at least one, and every one has a style", () => {
		let used = new Set<HandmadeId>(Object.values(HANDMADE_OF).flat());

		expect(Object.values(HANDMADE_OF).every(({ length }) => length > 0)).toBe(true);
		expect([...used].sort()).toEqual([...HANDMADE_IDS].sort());
	});
});

describe("the floors with a room made by hand", () => {
	test("some floors have one, never two, and most have none", () => {
		let counts = FLOORS.map(
			({ rooms }) => rooms.filter(({ world }) => world.handmade !== undefined).length,
		);
		let share = MADE.length / FLOORS.length;

		expect(Math.max(...counts)).toBe(1);
		expect(share).toBeGreaterThan(0.2);
		expect(share).toBeLessThan(0.5);
	});

	test("each one is told apart from the ones that can be decorated, and is of its style", () => {
		for (let { room } of MADE) {
			let { adorned, detail, handmade, kind, style, veins } = room.world;

			expect({ adorned, detail, kind, veins }).toEqual({
				adorned: true,
				detail: null,
				kind: "combat",
				veins: [],
			});
			expect(HANDMADE_OF[style]).toContain(handmade);
		}
	});

	test("a floor a playthrough already knew has none", () => {
		for (let { floor, seed, world } of MADE) {
			let known = build(seed, floor, { ...world, branched: floor });

			expect(known.some((room) => room.world.handmade !== undefined)).toBe(false);
		}
	});

	test("a day after, the room is the same with other foes", () => {
		for (let { floor, room, seed, world } of MADE.slice(0, 12)) {
			let next = build(seed, floor, world, 2)[room.id]!;

			expect(next.tiles).toEqual(room.tiles);
			expect(next.fixtures).toEqual(room.fixtures);
			expect(next.world).toEqual(room.world);
		}
	});

	test("foes wait on free ground, and a chest stands on its own tile", () => {
		for (let { floor, room, seed } of MADE) {
			let where = `seed ${seed} floor ${floor} ${room.world.handmade}`;

			expect(room.foes.length, where).toBeGreaterThan(0);
			for (let { x, y } of room.foes) expect(isSolid(room, x, y), where).toBe(false);
			for (let { x, y } of room.fixtures) {
				expect(room.tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)], where).toBe("c");
			}
		}
	});

	test("everything else on the floor is what it was without it", () => {
		for (let { floor, room, seed, world } of MADE.slice(0, 30)) {
			let others = build(seed, floor, world).filter(({ id }) => id !== room.id);
			vi.mocked(chooseHandmade).mockReturnValueOnce(null);
			let plain = build(seed, floor, world);

			expect(plain[room.id]!.world.handmade).toBeUndefined();
			expect(plain.filter(({ id }) => id !== room.id)).toEqual(others);
			expect(room.doors).toEqual(plain[room.id]!.doors);
			expect(spanOf(room)).toEqual(spanOf(plain[room.id]!));
		}
	});
});

/** A common room to make each plan of, with its four doors. */
const COMMON = FLOORS.flatMap(({ rooms }) => rooms).find(
	({ doors, tiles, world }) =>
		world.kind === "combat" && tiles.length === 12 && tiles[0]!.length === 20 && doors.down,
)!;

describe("inside of a room made by hand", () => {
	test.each(HANDMADE_IDS)(
		"whoever waits behind the scenery of the %s finds the character",
		(id) => {
			let game = new Game(3, { ...readyProgress(), deepest: 1 });
			game.travelTo(2);
			let room = rebuildAs({ ...COMMON, id: 1, foes: [], fixtures: [] }, id);
			game.rooms[1] = room;
			game.current = 1;
			let corners = room.tiles.flatMap((line, row) =>
				Array.from(line).flatMap((sign, column) =>
					sign === "." && row > 3 && row < 10 && (column === 2 || column === 17)
						? [{ x: column * TILE + 8, y: row * TILE + 12 }]
						: [],
				),
			);
			for (let from of [corners[0]!, corners.at(-1)!]) {
				let foe = createFoe(1, "skeleton", { ...from }, { floor: 1 });
				let far = corners.reduce((best, at) =>
					Math.hypot(at.x - from.x, at.y - from.y) > Math.hypot(best.x - from.x, best.y - from.y)
						? at
						: best,
				);
				foe.action = { kind: "hunt", time: 0 };
				room.foes = [foe];
				Object.assign(game.hero, far);
				let closest = Infinity;
				for (let tick = 0; tick < 60 * 14 && closest > 40; tick++) {
					game.step({ ...NO_CONTROLS });
					closest = Math.min(closest, Math.hypot(foe.x - far.x, foe.y - far.y));
				}

				expect(closest, `${id} from ${from.x} ${from.y}`).toBeLessThanOrEqual(40);
			}
		},
	);

	test("what was left in the middle of the scenery is given back beside it", () => {
		for (let id of HANDMADE_IDS) {
			let room = rebuildAs(COMMON, id);
			for (let [row, line] of room.tiles.entries()) {
				for (let [column, sign] of Array.from(line).entries()) {
					if (sign !== "x") continue;
					let { x, y } = stepOutOfRock(room, { x: column * TILE + 8, y: row * TILE + 11 });
					expect(isSolid(room, x, y), `${id} at ${column} ${row}`).toBe(false);
				}
			}
		}
	});
});
