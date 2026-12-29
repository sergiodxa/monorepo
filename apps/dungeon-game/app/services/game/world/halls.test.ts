/**
 * The halls under the safe zones: one on each floor with a safe zone, beside a floor that is the one its seed
 * always made, with a door both rooms share and a way open to every tile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Room } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { mapFloor } from "../../play/floor-map";
import { layHud, mapWindow } from "../../play/hud-layout";
import { Game, NO_CONTROLS } from "../engine";
import { bareFloor } from "../floors";
import { CAST } from "../foes/parties";
import { DEFAULT_LOOK } from "../look";
import { fits, standingOn, wayTo } from "../movement";
import { readSave, SAVE_VERSION } from "../save";

import { createFloor } from "./dungeon";
import {
	doorShift,
	HALL,
	isDoorway,
	isHall,
	isSanctuary,
	SCREEN,
	sizeOf,
	spanOf,
	TILE,
} from "./geometry";
import { withoutHall } from "./halls";
import { hasSafeZone } from "./strata";

/** The playthroughs looked at. */
const SEEDS = [1, 3, 42, 481516, 7919] as const;

/** The floors looked at, past the first strata of the Abyss. */
const FLOORS = Array.from({ length: 95 }, (_, index) => index + 1);

/** A playthrough standing at the entrance of a floor. */
function below(floor: number, seed = 3): Game {
	let progress = { ...readyProgress(), growth: growthAt(floor), deepest: floor };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	return game;
}

/** Walks through the near door of the entrance until the hall is on the screen. */
function enter(game: Game): void {
	for (let i = 0; i < 1200 && !isHall(game.room); i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, { x: 160, y: 191 }) });
	}
	expect(isHall(game.room)).toBe(true);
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
			let [, ...others] = withoutHall(bareFloor(seed, progress, floor));
			let still = (room: object) => JSON.parse(JSON.stringify(room));
			let aside = beside(bareFloor(seed, progress, floor));
			let common = ({ id }: { id: number }) => id !== aside;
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
			let door = (SCREEN.width / 2 + doorShift(hall)) / TILE;
			let reached = new Set([door]);
			for (let tile of reached) {
				for (let next of [tile - 1, tile + 1, tile - columns, tile + columns]) {
					if (hall.tiles[Math.floor(next / columns)]?.[next % columns] === ".") reached.add(next);
				}
			}
			expect(reached.size).toBe(hall.tiles.join("").replaceAll(/[^.]/g, "").length);
			expect(fits(hall, standingOn(door, 3))).toBe(true);
			expect(isDoorway(hall, door * TILE, 24)).toBe(true);
			expect(isDoorway(hall, 20 * TILE, 12 * TILE)).toBe(false);
		}
	});

	test("are walked into and out of in a straight line, over either half", () => {
		let shifts = new Set<number>();
		for (let seed of SEEDS) {
			let game = below(5, seed);
			enter(game);
			let shift = doorShift(game.room);
			shifts.add(shift);
			expect(Math.abs(game.hero.x - shift - SCREEN.width / 2)).toBeLessThan(12);
			expect(fits(game.room, game.hero)).toBe(true);
			for (let i = 0; i < 60; i++) game.step({ ...NO_CONTROLS, move: { x: 0, y: 1 } });
			for (let i = 0; i < 200 && isHall(game.room); i++) {
				game.step({ ...NO_CONTROLS, move: { x: 0, y: -1 } });
			}
			expect(game.current).toBe(0);
			expect(Math.abs(game.hero.x - SCREEN.width / 2)).toBeLessThan(12);
		}
		expect(shifts).toEqual(new Set([0, SCREEN.width]));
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
		enter(next);
	});

	test("are on both maps with their whole size, in line with their door", () => {
		let game = below(5);
		let map = mapFloor(game, { width: 400, height: 300 });
		let [entrance, hall] = [map.rooms.find(({ id }) => id === 0)!, map.rooms.at(-1)!];
		expect(hall.id).toBe(game.rooms.length - 1);
		expect(hall.width).toBeGreaterThan(entrance.width * 2);
		expect(hall.height).toBeGreaterThan(entrance.height * 2);
		expect(hall.y).toBeGreaterThan(entrance.y + entrance.height);
		expect(map.width).toBeGreaterThanOrEqual(hall.x + hall.width);
		expect(map.height).toBeGreaterThanOrEqual(hall.y + hall.height);
		let wide = mapWindow(game, layHud("wide", 400, game.progress.belt));
		let at = game.rooms.at(-1)!.at;
		expect(wide.at.y + wide.rows).toBe(at.y + HALL.down);
	});
});
