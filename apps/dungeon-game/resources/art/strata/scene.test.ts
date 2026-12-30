/**
 * Checks that whatever the world puts in a room has a drawing in the stratum of its floor, over the
 * floors of a whole playthrough, and that the light goes with the ones who wait below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { createFloor } from "~/app/services/game/floor";
import { isLitRoom } from "~/app/services/game/world/lit";
import { newWorld } from "~/app/services/game/world/memory";

import type { Grid } from "../sprite";

import { lookOf } from "./paint";
import { layWorld } from "./scene";

import { createAbyss, createRefuge, createStratum } from "./index";

/** A playthrough of its own for the tests. */
const SEED = 5;

/** Floors of every stratum, with their hazards, a safe zone, a city, a boss and the great door. */
const FLOORS = [2, 5, 14, 15, 17, 32, 35, 46, 62, 75, 80, 95] as const;

/** Every floor of the dungeon down to the last one of the Abyss, for what no shape of room may lose. */
const EVERY_FLOOR = Array.from({ length: 100 }, (_, index) => index + 1);

/** The rooms of a floor with their world, which every floor has once the world is known. */
function roomsOf(floor: number): (Room & { world: RoomWorld })[] {
	let rooms = createFloor(SEED, { floor, day: 1, world: newWorld({ seed: SEED, run: "a" }) });
	return rooms.flatMap(({ world, ...room }) => (world === undefined ? [] : [{ ...room, world }]));
}

/** Every tile the stratum of a floor comes with. */
function tilesOf(floor: number): Readonly<Record<string, Grid>> {
	let look = lookOf(roomsOf(floor)[0]!.world, floor);
	let stratum = look.isAbyss
		? createAbyss(look.rules, look)
		: createStratum(look.stratum, look.colors, look.style);
	return createRefuge(stratum).tiles;
}

describe("the rooms of the world", () => {
	test.each(FLOORS)("of floor %i have a drawing for everything in them", (floor) => {
		let tiles = tilesOf(floor);
		let missing = new Set<string>();
		for (let room of roomsOf(floor)) {
			let layout = layWorld(room, { floor, place: "floor", seed: SEED });
			let used = [
				...layout.ground,
				...layout.pillars,
				...layout.moving.flat(),
				...layout.thickets,
				...layout.crystals.flatMap(({ asleep, awake }) => [...asleep, ...awake]),
				...layout.stands.flatMap((stand) => stand.tiles),
			];
			for (let { tile } of used) if (!Object.hasOwn(tiles, tile)) missing.add(tile);
		}
		expect([...missing]).toEqual([]);
	});

	test.each(EVERY_FLOOR)(
		"of floor %i have crystal in the far wall wherever it is dark",
		(floor) => {
			for (let room of roomsOf(floor)) {
				let layout = layWorld(room, { floor, place: "floor", seed: SEED });
				let walls = layout.ground.filter(({ tile }) => /^(face-\d+|niche|post)-/.test(tile));
				let isWall = new Set(walls.map(({ x, y }) => `${x},${y}`));
				if (!isLitRoom(room)) expect(layout.crystals, `room ${room.id}`).not.toHaveLength(0);
				for (let { asleep, awake, from, to } of layout.crystals) {
					for (let { x, y } of [...asleep, ...awake]) expect(isWall).toContain(`${x},${y}`);
					let grown = layout.veins.filter(({ x, y }) => x >= from.x && x < to.x && y >= from.y);
					expect(grown.filter(({ y }) => y < to.y)).toEqual([]);
				}
			}
		},
	);

	test("light up everybody who waits in a safe zone", () => {
		let room = roomsOf(5).find(({ world }) => world.kind === "safe")!;
		let { lamps, residents } = layWorld(room, { floor: 5, place: "floor", seed: SEED });
		expect(residents).toHaveLength(5);
		for (let { x } of residents) expect(lamps.some((lamp) => lamp.x === x)).toBe(true);
	});

	test("open the grave that was searched", () => {
		let room = roomsOf(2)[0]!;
		let place = { floor: 2, place: "floor", seed: SEED } as const;
		let world: RoomWorld = {
			...room.world,
			fixtures: [{ kind: "grave", x: 168, y: 128, used: true }],
		};
		let { stands } = layWorld({ ...room, world }, place);
		expect(stands[0]!.tiles.map(({ tile }) => tile)).toEqual([
			"grave-open-upper",
			"grave-open-lower",
		]);
	});
});
