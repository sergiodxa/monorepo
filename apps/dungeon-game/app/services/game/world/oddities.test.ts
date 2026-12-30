/**
 * The small wrong details of a playthrough: rare, seldom the same twice, out of the way of everything that is used,
 * and nothing but a drawing over the room the seed made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "~/app/test/game";

import { bareFloor } from "../floors";

import type { Oddity } from "./oddities";
import type { WorldRoom } from "./types";

import { ODDITIES } from "./balance";
import { sizeOf, TILE } from "./geometry";
import { newWorld } from "./memory";
import {
	canBeOdd,
	hasTable,
	leaveOddities,
	odditiesOn,
	ODDITY_IDS,
	placesFor,
	pointsOf,
	shapeOf,
} from "./oddities";
import { stratumOf, stratumOfStyle } from "./strata";

/** The seeds looked at. */
const SEEDS = [3, 42] as const;

/** The rooms of a floor of a playthrough. */
function roomsOf(seed: number, floor: number): WorldRoom[] {
	let world = newWorld({ seed, run: "a" });
	return bareFloor(seed, readyProgress({ world }), floor) as WorldRoom[];
}

/** The floors down to the door of the Abyss. */
const FLOORS = Array.from({ length: 75 }, (_, index) => index + 1);

/** Every room with a detail on the floors of a playthrough down to the door of the Abyss. */
function oddRooms(seed: number): { floor: number; room: WorldRoom; oddity: Oddity }[] {
	return FLOORS.filter(
		(floor) => hasTable(seed, floor) || odditiesOn(seed, floor).length > 0,
	).flatMap((floor) =>
		roomsOf(seed, floor).flatMap((room) => {
			let { oddity } = room.world;
			return oddity === undefined ? [] : [{ floor, room, oddity }];
		}),
	);
}

describe.each(SEEDS)("the details of playthrough %i", (seed) => {
	let found = oddRooms(seed);

	test("are one every several floors at most, and never many times the same", () => {
		let times = ODDITY_IDS.map((id) => found.filter(({ oddity }) => oddity.id === id).length);

		expect(found.length).toBeGreaterThan(12);
		expect(found.length).toBeLessThanOrEqual(
			Math.ceil(75 / ODDITIES.every) + Math.ceil(75 / ODDITIES.table),
		);
		expect(new Set(found.map(({ floor }) => floor)).size).toBe(found.length);
		expect(Math.max(...times)).toBeLessThanOrEqual(3);
	});

	test("are in rooms of their kind, inside them, and odd for the stratum they are in", () => {
		for (let { floor, oddity, room } of found) {
			let { columns, fits, rows } = shapeOf(oddity.id);
			let size = sizeOf(room);
			expect(canBeOdd(room.world, oddity.id)).toBe(true);
			expect(oddity.x / TILE + columns).toBeLessThan(size.columns);
			expect(oddity.y / TILE + rows).toBeLessThan(size.rows);
			expect(fits).toContain(stratumOfStyle(stratumOf(seed, floor).style));
		}
	});

	test("keep away from chests, bodies, notes and crystal", () => {
		for (let { oddity, room } of found) {
			let { columns, rows } = shapeOf(oddity.id);
			let middle = { x: oddity.x + (columns * TILE) / 2, y: oddity.y + (rows * TILE) / 2 };
			for (let { x, y } of [...room.fixtures, ...room.world.fixtures, ...room.world.veins]) {
				expect(Math.hypot(x - middle.x, y - middle.y)).toBeGreaterThanOrEqual(ODDITIES.used);
			}
		}
	});

	test("have their table only where nobody fights, on solid floor with room to walk all around", () => {
		let tables = found.filter(({ oddity }) => oddity.id === "table");

		expect(tables.length).toBeGreaterThan(0);
		for (let { oddity, room } of tables) {
			let [column, foot] = [oddity.x / TILE, oddity.y / TILE + 1];
			let around = [-1, 0, 1].map((down) => room.tiles[foot + down]!.slice(column - 1, column + 3));
			expect(room.world.kind).toBe("safe");
			expect(room.foes).toEqual([]);
			expect(around).toEqual(["....", ".xx.", "...."]);
		}
	});

	test("are the same every time the floor is made", () => {
		let { floor, oddity, room } = found[0]!;

		expect(roomsOf(seed, floor)[room.id]!.world.oddity).toEqual(oddity);
	});
});

test("a detail changes nothing else of its floor", () => {
	let floor = FLOORS.find((one) => !hasTable(3, one) && odditiesOn(3, one).length > 0)!;
	let rooms = roomsOf(3, floor);
	for (let { world } of rooms) delete world.oddity;
	let before = structuredClone(rooms);

	leaveOddities(3, { floor }, rooms);

	expect(rooms.filter(({ world }) => world.oddity !== undefined)).toHaveLength(1);
	for (let { world } of rooms) delete world.oddity;
	expect(rooms).toEqual(before);
});

test("a room with another decoration gets no detail", () => {
	let { floor } = oddRooms(3)[0]!;
	for (let field of ["adorned", "idols", "enormous"]) {
		let rooms = roomsOf(3, floor);
		for (let { world } of rooms) {
			delete world.oddity;
			Object.assign(world, { [field]: [] });
		}

		leaveOddities(3, { floor }, rooms);

		expect(rooms.some(({ world }) => world.oddity !== undefined)).toBe(false);
	}
});

test("a snowman takes a pillar that stands alone", () => {
	let [room] = roomsOf(3, 1).filter(({ id }) => id === 1) as [WorldRoom];
	let wall = "#".repeat(20);
	let empty = `#${".".repeat(18)}#`;
	let pillars = "#....oo.....o......#";
	room.tiles = [wall, wall, wall, empty, empty, pillars, empty, empty, empty, empty, empty, wall];
	room.fixtures = [];
	room.world = {
		...room.world,
		detail: null,
		fixtures: [],
		ground: room.tiles.map((row) => ".".repeat(row.length)),
		veins: [],
	};

	expect(placesFor(room, "snowman")).toEqual([{ x: 12 * TILE, y: 4 * TILE }]);
});

test("a detail on the wall leaves room beside it for the crystal of a dark room", () => {
	let [room] = roomsOf(3, 1).filter(({ id }) => id === 1) as [WorldRoom];
	let wall = "#".repeat(20);
	let place = (inside: string) => {
		room.tiles = [wall, wall, wall, ...Array.from({ length: 5 }, () => inside), wall];
		room.fixtures = [];
		room.doors = {};
		let ground = room.tiles.map((row) => ".".repeat(row.length));
		room.world = { ...room.world, detail: null, fixtures: [], ground, veins: [] };
		return placesFor(room, "window").length;
	};

	expect(place(`#${".".repeat(18)}#`)).toBeGreaterThan(0);
	expect(place(`#${".".repeat(5)}${"#".repeat(14)}`)).toBe(0);
});

test("reads where the detail of any style is, whatever shape it keeps it in", () => {
	expect(pointsOf({ things: [{ x: 40, y: 88, waits: 1 }] })).toEqual([{ x: 40, y: 88 }]);
	expect(pointsOf({ tiles: [{ column: 2, row: 3 }] })).toEqual([{ x: 40, y: 56 }]);
	expect(pointsOf({ rows: ["..", ".x"] })).toEqual([{ x: 24, y: 24 }]);
	expect(pointsOf({ along: "x", line: 2, from: 1, to: 3 })).toEqual([
		{ x: 24, y: 40 },
		{ x: 40, y: 40 },
		{ x: 56, y: 40 },
	]);
	expect(pointsOf({ from: { x: 8, y: 8 }, to: { x: 8, y: 40 } })).toContainEqual({ x: 8, y: 24 });
	expect(pointsOf(undefined)).toEqual([]);
});
