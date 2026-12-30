/**
 * The enormous things of the dungeon: rare, on walls or under ice only, clear of whatever is used, and with the floor
 * around them the one its seed always made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Progress } from "../types";

import { readyProgress } from "../../../test/game";
import { bareFloor } from "../floors";

import type { EnormousId } from "./enormous";

import { DEPTHS, ENORMOUS } from "./balance";
import {
	ENORMOUS_OF,
	ENORMOUS_SIZES,
	enormousFloors,
	hasEnormous,
	leaveEnormous,
	placeEnormous,
	stretchesOf,
} from "./enormous";
import { TILE } from "./geometry";
import { stratumOf } from "./strata";

/** The playthroughs looked at. */
const SEEDS = [3, 42] as const;

/** The first floor of each stratum looked at, two of the Abyss among them. */
const STARTS = Array.from({ length: 7 }, (_, index) => index * DEPTHS.stratum + 1);

/** A playthrough of today, where the dungeon was never only caves. */
function ready(): Progress {
	let progress = readyProgress();
	return { ...progress, world: { ...progress.world, charted: 0 } };
}

/** The floors of a playthrough chosen to have one, with their rooms. */
function chosenFloors(seed: number) {
	let progress = ready();
	return STARTS.flatMap((from) => enormousFloors(seed, from, progress.world)).map((one) => ({
		...one,
		rooms: bareFloor(seed, progress, one.floor),
	}));
}

/** What each playthrough has, made once for every test that only reads it. */
const MADE = new Map(SEEDS.map((seed) => [seed, chosenFloors(seed)]));

/** Every room with one, with its floor. */
function roomsWith(seed: (typeof SEEDS)[number]) {
	return MADE.get(seed)!.flatMap(({ floor, rooms }) =>
		rooms.flatMap((room) => {
			let enormous = room.world?.enormous;
			return enormous === undefined ? [] : [{ enormous, floor, room }];
		}),
	);
}

/** A room of any shape, empty. */
function shaped(...tiles: string[]) {
	let [first] = MADE.get(3)!;
	let room = structuredClone(first!.rooms[1]!);
	return { ...room, tiles, fixtures: [], world: { ...room.world!, fixtures: [], ground: tiles } };
}

describe("the enormous things of the dungeon", () => {
	test.each(SEEDS)(
		"show both of each stratum on two of its floors, one a floor, on seed %i",
		(seed) => {
			let found = roomsWith(seed);
			for (let from of STARTS) {
				let inside = found.filter(({ floor }) => floor >= from && floor < from + DEPTHS.stratum);
				let { id } = stratumOf(seed, from, ready().world);
				expect(new Set(inside.map(({ floor }) => floor)).size).toBe(inside.length);
				expect(inside.map(({ enormous }) => enormous.id).sort()).toEqual(
					[...ENORMOUS_OF[id]].sort(),
				);
			}
		},
	);

	test.each(SEEDS)(
		"are on the far wall or under ice, clear of what is used, on seed %i",
		(seed) => {
			for (let { enormous, room } of roomsWith(seed)) {
				let { column, columns, id, row, rows } = enormous;
				let box = Array.from({ length: columns * rows }, (_, index) => ({
					x: column + (index % columns),
					y: row + Math.floor(index / columns),
				}));
				if (ENORMOUS_SIZES[id].isUnderIce) {
					let ice = box.filter(({ x, y }) => room.world!.ground[y]?.[x] === "i");
					expect(ice.length).toBeGreaterThanOrEqual(ENORMOUS.ice);
					continue;
				}
				expect(box.every(({ x, y }) => room.tiles[y]![x] === "#")).toBe(true);
				let used = [...room.fixtures, ...room.world!.fixtures];
				let isOver = used.some(
					({ x, y }) =>
						x > column * TILE && x < (column + columns) * TILE && y < (row + rows) * TILE + 12,
				);
				expect(isOver).toBe(false);
			}
		},
	);

	test("change nothing else of a floor, and are the same every day", () => {
		let progress = ready();
		for (let { floor, rooms } of MADE.get(3)!.slice(0, 4)) {
			let before = structuredClone(rooms);
			for (let { world } of before) delete world?.oddity;
			let after = structuredClone(before);
			for (let { world } of after) delete world?.enormous;
			leaveEnormous(3, { floor, world: progress.world }, after);
			expect(after).toEqual(before);
			let tomorrow = bareFloor(3, { ...progress, day: 9 }, floor);
			expect(tomorrow.map(({ world }) => world?.enormous)).toEqual(
				rooms.map(({ world }) => world?.enormous),
			);
		}
	});

	test("keep out of the rooms with scenery of their own", () => {
		let { floor, rooms } = MADE.get(3)![0]!;
		let bare = structuredClone(rooms);
		for (let { world } of bare) delete world?.enormous;
		let taken = rooms.findIndex(hasEnormous);
		bare[taken]!.world!.adorned = true;
		leaveEnormous(3, { floor, world: ready().world }, bare);
		expect(hasEnormous(bare[taken]!)).toBe(false);
		for (let { world } of bare) {
			delete world?.enormous;
			if (world !== undefined) world.adorned = true;
		}
		leaveEnormous(3, { floor, world: ready().world }, bare);
		expect(bare.some(hasEnormous)).toBe(false);
	});

	test("take only the plain stretches of far wall in a room of any shape", () => {
		let room = shaped(
			"####################",
			"####################",
			"#######..###########",
			"#######..#####.....#",
			"#######..#####.....#",
			"#..................#",
			"#..................#",
			"####################",
		);
		expect(stretchesOf(room)).toEqual([
			{ column: 14, row: 0, columns: 5, rows: 3 },
			{ column: 1, row: 2, columns: 5, rows: 3 },
			{ column: 10, row: 2, columns: 3, rows: 3 },
		]);
		let small = (Object.keys(ENORMOUS_SIZES) as EnormousId[]).map((id) =>
			placeEnormous(id, room, createRandom(1)),
		);
		expect(small.every((one) => one === null)).toBe(true);
	});

	test("cover a whole wall when they go on, however long it is", () => {
		let line = (sign: string) => `#${sign.repeat(38)}#`;
		let room = shaped(line("#"), line("#"), line("#"), line("."), line("."), line("#"));
		expect(placeEnormous("root", room, createRandom(1))).toMatchObject({ column: 1, columns: 38 });
	});
});
