/**
 * The halls: one on each floor with a safe zone, hanging from any side of an ordinary room of a floor that is the one
 * its seed always made, with a door both rooms share and a way open to every tile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Progress, Room, Side } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { mapFloor } from "../../play/floor-map";
import { layHud, mapWindow } from "../../play/hud-layout";
import { Game, NO_CONTROLS } from "../engine";
import { bareFloor } from "../floors";
import { CAST } from "../foes/parties";
import { DEFAULT_LOOK } from "../look";
import { fits } from "../movement";
import { readSave, SAVE_VERSION } from "../save";

import { createFloor } from "./dungeon";
import {
	doorAt,
	doorShift,
	HALL,
	isDoorway,
	isHall,
	isSanctuary,
	OPPOSITE,
	SIDES,
	sizeOf,
	spanOf,
	STEPS,
	TILE,
} from "./geometry";
import { withoutHall } from "./halls";
import { newWorld, settleWorld } from "./memory";
import { hasSafeZone } from "./strata";

/** The playthroughs looked at. */
const SEEDS = [1, 3, 42, 481516, 7919] as const;

/** What decorates a finished floor, chosen among its rooms with the hall already there. */
const DECORATIONS = new Set(["enormous", "idols", "oddity"]);

/** The floors looked at, past the first strata of the Abyss. */
const FLOORS = Array.from({ length: 95 }, (_, index) => index + 1);

/** A playthrough standing at the entrance of a floor. */
function below(floor: number, seed = 3): Game {
	let progress = { ...readyProgress(), growth: growthAt(floor), deepest: floor };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	return game;
}

/** The playthrough of these tests as it was while every hall was under a safe zone. */
function known(progress: Progress = readyProgress()): Progress {
	return { ...progress, world: { ...progress.world, hung: 200 } };
}

/** The hall of a floor, the room it hangs from and the side of that room its door is on. */
function hangingOf(rooms: ReadonlyArray<Room>): { hall: Room; host: Room; side: Side } {
	let hall = rooms.find(isHall)!;
	let host = rooms[Object.values(hall.doors)[0]!]!;
	let side = SIDES.find((one) => host.doors[one] === hall.id)!;
	return { hall, host, side };
}

/** Puts the character in front of the door that leads to the hall of the floor, and answers which side it is on. */
function faceHall(game: Game): Side {
	let { host, side } = hangingOf(game.rooms);
	for (let room of game.rooms) room.foes = [];
	game.current = host.id;
	stepIn(game, side);
	return side;
}

/** Stands the character on the inside of a door of the room they are in. */
function stepIn(game: Game, side: Side): void {
	let { x, y } = doorAt(game.room, side);
	let [across, down] = { up: [0, 22], down: [0, -14], left: [18, 4], right: [-18, 4] }[side];
	Object.assign(game.hero, { x: x + across!, y: y + down! });
}

/** Walks to one side until the character is in another room. */
function leaveBy(game: Game, side: Side): void {
	let { current } = game;
	for (let i = 0; i < 200 && game.current === current; i++) {
		game.step({ ...NO_CONTROLS, move: STEPS[side] });
	}
}

/** The room whose wall opens to the sanctuary of a floor, or null on one without. */
function beside(rooms: ReadonlyArray<Room>): number | null {
	return Object.values(rooms.find(isSanctuary)?.doors ?? {})[0] ?? null;
}

describe("halls", () => {
	test.each(SEEDS)("are on every floor with a safe zone and on no other, on seed %i", (seed) => {
		let progress = readyProgress();
		for (let floor of FLOORS) {
			let halls = bareFloor(seed, progress, floor).filter(isHall);
			expect(halls, `floor ${floor}`).toHaveLength(hasSafeZone(floor) ? 1 : 0);
		}
	});

	test.each(SEEDS)("leave the rest of the floor as it was, on seed %i", (seed) => {
		let progress = { ...readyProgress() };
		for (let floor of FLOORS.filter(hasSafeZone)) {
			let { day, world } = progress;
			let before = createFloor(seed, { day, floor, world, cast: CAST });
			let rooms = bareFloor(seed, progress, floor);
			let [, ...others] = withoutHall(rooms);
			let still = (room: object) =>
				JSON.parse(JSON.stringify(room), (key, value) =>
					DECORATIONS.has(key) ? undefined : value,
				);
			let opened = new Set([beside(rooms), hangingOf(rooms).host.id]);
			let common = ({ id }: { id: number }) => !opened.has(id);
			expect(others.filter(common).map(still)).toEqual(before.slice(1).filter(common).map(still));
		}
	});

	test.each(SEEDS)("take four places nobody has, on seed %i", (seed) => {
		for (let floor of FLOORS.filter(hasSafeZone)) {
			let rooms = bareFloor(seed, readyProgress(), floor);
			let places = rooms.flatMap((room) => {
				let { across, down } = spanOf(room);
				return Array.from({ length: across * down }, (_, index) => {
					return `${room.at.x + (index % across)},${room.at.y + Math.floor(index / across)}`;
				});
			});
			expect(new Set(places).size).toBe(places.length);
		}
	});

	test.each(SEEDS)("have every free tile within reach of the door, on seed %i", (seed) => {
		for (let floor of FLOORS.filter(hasSafeZone)) {
			let hall = bareFloor(seed, readyProgress(), floor).find(isHall)!;
			let { columns, rows } = sizeOf(hall);
			expect({ columns, rows }).toEqual({ columns: HALL.columns, rows: HALL.rows });
			expect(hall.world!.ground.map((row) => row.length)).toEqual(hall.tiles.map(() => columns));
			let [side] = SIDES.filter((one) => hall.doors[one] !== undefined);
			let door = doorAt(hall, side!);
			let [column, row] = [Math.floor(door.x / TILE), Math.floor(door.y / TILE)];
			let reached = new Set([row * columns + column]);
			for (let tile of reached) {
				let beside = [tile - columns, tile + columns];
				if (tile % columns > 0) beside.push(tile - 1);
				if (tile % columns < columns - 1) beside.push(tile + 1);
				for (let next of beside) {
					if (hall.tiles[Math.floor(next / columns)]?.[next % columns] === ".") reached.add(next);
				}
			}
			expect(reached.size).toBe(hall.tiles.join("").replaceAll(/[^.]/g, "").length);
			expect(isDoorway(hall, door.x, door.y)).toBe(true);
			expect(isDoorway(hall, 20 * TILE, 12 * TILE)).toBe(false);
		}
	});

	test.each(["up", "right", "down", "left"] as const)(
		"are walked into and out of in a straight line by a door on the side %s",
		(wanted) => {
			let screens = new Set<string>();
			for (let seed = 1; seed < 80 && screens.size < 2; seed++) {
				let game = below(20, seed);
				if (hangingOf(game.rooms).side !== wanted) continue;
				let from = faceHall(game);
				let { current, hero } = game;
				let isAcross = from === "left" || from === "right";
				let before = doorAt(game.room, from);
				let off = isAcross ? hero.y - before.y : hero.x - before.x;
				leaveBy(game, from);
				expect(isHall(game.room), `seed ${seed}`).toBe(true);
				let back = OPPOSITE[from];
				let door = doorAt(game.room, back);
				screens.add(`${doorShift(game.room, back)}`);
				expect(isAcross ? hero.y - door.y : hero.x - door.x).toBeCloseTo(off);
				expect(fits(game.room, hero)).toBe(true);
				leaveBy(game, back);
				expect(game.current).toBe(current);
				expect(fits(game.room, hero)).toBe(true);
			}
			expect(screens.size).toBe(2);
		},
	);

	test("open on all four sides, mostly from an ordinary room, and never on the way down", () => {
		let sides = new Map<Side, number>();
		let isUnderSafe = 0;
		let all = SEEDS.flatMap((seed) =>
			FLOORS.filter(hasSafeZone).map((floor) => bareFloor(seed, readyProgress(), floor)),
		);
		for (let rooms of all) {
			let { hall, host, side } = hangingOf(rooms);
			sides.set(side, (sides.get(side) ?? 0) + 1);
			expect(["safe", "combat", "hazard", "nest", "champion", "quiet"]).toContain(host.world!.kind);
			if (host.world!.kind === "safe") isUnderSafe++;
			expect(Object.keys(hall.doors)).toHaveLength(1);
			expect(hall.fixtures).toEqual([]);
			expect(host.fixtures.some(({ kind }) => kind === "stairs-down")).toBe(false);
		}
		for (let side of SIDES) expect(sides.get(side), side).toBeGreaterThan(all.length * 0.05);
		expect(isUnderSafe / all.length).toBeLessThan(0.35);
	});

	test("stay under the safe zone on the floors a playthrough knew, and move on the ones deeper", () => {
		let world = settleWorld({ ...newWorld({ seed: 3, run: "a" }), hung: null }, 20);
		expect(world.hung).toBe(20);
		let old = known();
		let progress = { ...readyProgress(), world: { ...old.world, hung: world.hung } };
		let still = (rooms: Room[]) => JSON.parse(JSON.stringify(rooms));
		for (let seed of SEEDS) {
			for (let floor of [5, 10, 20]) {
				let rooms = bareFloor(seed, progress, floor);
				expect(still(rooms)).toEqual(still(bareFloor(seed, old, floor)));
				expect(hangingOf(rooms)).toMatchObject({ side: "down", host: { id: 0 } });
			}
		}
		let moved = SEEDS.flatMap((seed) =>
			[25, 35, 40].map((floor) => hangingOf(bareFloor(seed, progress, floor)).host.id),
		);
		expect(moved.filter((id) => id !== 0).length).toBeGreaterThan(moved.length / 2);
	});

	test("keep the bag that was lost in one while it was under the safe zone", () => {
		let progress = { ...known(), deepest: 5, visited: [5] };
		let { id } = bareFloor(3, progress, 5).find(isHall)!;
		let place = { floor: 5, room: id, x: 320, y: 200, crystals: 4, count: 4, coins: 0, items: [] };
		progress.bags = [{ ...place }];
		let game = new Game(3, progress);
		game.travelTo(5);
		let bag = game.rooms[id]!.fixtures.find(({ kind }) => kind === "bag");
		expect(isHall(game.rooms[id]!)).toBe(true);
		expect(bag).toMatchObject({ x: 320, y: 200 });
	});

	test("are gained by a trip saved on a floor from before them", async () => {
		let game = below(5);
		game.rooms[2]!.foes = game.rooms[2]!.foes.slice(1);
		let { progress, seed } = game;
		let trip = game.describeTrip()!;
		expect(trip.floors[0]!.rooms.some(({ id }) => id === game.rooms.length - 1)).toBe(false);
		let stored = JSON.stringify({
			version: SAVE_VERSION,
			seed,
			look: DEFAULT_LOOK,
			progress,
			trip,
		});
		let read = await readSave(stored);
		if (!isSuccess(read)) throw read.error;
		let next = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
		expect(next.rooms.filter(isHall)).toHaveLength(1);
		expect(next.rooms[2]!.foes).toHaveLength(game.rooms[2]!.foes.length);
		leaveBy(next, faceHall(next));
		expect(isHall(next.room)).toBe(true);
	});

	test("are on both maps with their whole size, whatever side they are on", () => {
		let seen = new Set<Side>();
		for (let seed = 1; seed < 80 && seen.size < 4; seed++) {
			let game = below(20, seed);
			let { hall, host, side } = hangingOf(game.rooms);
			host.visited = true;
			seen.add(side);
			let map = mapFloor(game, { width: 400, height: 300 });
			let [from, box] = [host, hall].map(({ id }) => map.rooms.find((one) => one.id === id)!);
			expect(box!.width).toBeGreaterThan(from!.width * 2);
			expect(box!.height).toBeGreaterThan(from!.height * 2);
			if (side === "up") expect(box!.y + box!.height).toBeLessThan(from!.y);
			if (side === "down") expect(box!.y).toBeGreaterThan(from!.y + from!.height);
			if (side === "left") expect(box!.x + box!.width).toBeLessThan(from!.x);
			if (side === "right") expect(box!.x).toBeGreaterThan(from!.x + from!.width);
			for (let { height, width, x, y } of [...map.rooms, ...map.ways]) {
				expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
				expect(x + width).toBeLessThanOrEqual(map.width);
				expect(y + height).toBeLessThanOrEqual(map.height);
			}
			game.current = hall.id;
			let wide = mapWindow(game, layHud("wide", 400, game.progress.belt));
			let ends = { x: hall.at.x + HALL.across, y: hall.at.y + HALL.down };
			expect(wide.at.x).toBeLessThanOrEqual(hall.at.x);
			expect(wide.at.y).toBeLessThanOrEqual(hall.at.y);
			expect(wide.at.x + wide.columns).toBeGreaterThanOrEqual(ends.x);
			expect(wide.at.y + wide.rows).toBeGreaterThanOrEqual(ends.y);
		}
		expect(seen.size).toBe(4);
	});
});
