/**
 * The tilesheet is whole and every room finds its tiles in it: grids of one size, a color for each
 * key in every palette, and a frame that closes around the home and around any floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room } from "~/app/services/game/types";

import { createFloor, createHome, TILE } from "~/app/services/game/floor";
import { createHomeOf } from "~/app/services/game/homes";
import { knownRooms } from "~/app/services/play/hud-layout";
import { kindle } from "~/app/services/play/render/light";

import type { Placement } from "./layout";
import type { Palette } from "./sprite";
import type { TileSet } from "./tiles";

import { layRoom, laySurroundings } from "./layout";
import { DETAIL } from "./sprite";
import * as stairs from "./stairs";
import { DUNGEON_PALETTES, DUNGEON_TILES, HOME_PALETTE, HOME_TILES } from "./tiles";

const SETS: [string, TileSet, Palette][] = [
	["home", HOME_TILES, HOME_PALETTE],
	...DUNGEON_PALETTES.map((palette, index): [string, TileSet, Palette] => [
		`dungeon ${index + 1}`,
		DUNGEON_TILES,
		palette,
	]),
];

/** The last tile at a place, by its column and row. */
function tileAt(tiles: Placement[], column: number, row: number): string | undefined {
	return tiles.filter(({ x, y }) => x === column * TILE && y === row * TILE).at(-1)?.tile;
}

describe("the tilesheet", () => {
	test.each(SETS)("%s has whole tiles and a color for each key", (_, tiles, palette) => {
		for (let grid of Object.values(tiles)) {
			expect(grid).toHaveLength(TILE * DETAIL);
			expect(grid.every((row) => row.length === TILE * DETAIL)).toBe(true);
			let keys = new Set(grid.join("").replaceAll(".", ""));
			expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
		}
	});
});

test("both stairs are whole", () => {
	for (let { grid, palette } of Object.values(stairs)) {
		expect(new Set(grid.map((row) => row.length)).size).toBe(1);
		let keys = new Set(grid.join("").replaceAll(".", ""));
		expect([...keys].filter((key) => palette[key] === undefined)).toEqual([]);
	}
});

describe("the layout", () => {
	test("finds a tile for every place of any floor", () => {
		for (let seed of [1, 7, 42]) {
			for (let floor of [1, 2, 3, 6, 9, 14, 50]) {
				for (let room of createFloor(seed, { floor })) {
					let { ground, pillars } = layRoom(room, { place: "floor", seed, floor });
					let missing = [...ground, ...pillars].filter(({ tile }) => !(tile in DUNGEON_TILES));
					expect(missing).toEqual([]);
				}
			}
		}
		let stone = laySurroundings(20, 12, 7);
		expect(stone.every(({ tile }) => tile in DUNGEON_TILES && tile in HOME_TILES)).toBe(true);
	});

	test("lays the same room the same way every time", () => {
		let [, room] = createFloor(7, { floor: 2 });
		let place = { place: "floor", seed: 7, floor: 2 } as const;

		expect(layRoom(room!, place)).toEqual(layRoom(room!, place));
	});

	test("closes the frame of the home around its far wall and its four corners", () => {
		let { ground } = layRoom(createHome(), { place: "home", seed: 7, floor: 0 });

		expect(ground.filter(({ tile }) => !(tile in HOME_TILES))).toEqual([]);
		expect(tileAt(ground, 4, 2)).toBe("corner-0010");
		expect(tileAt(ground, 15, 2)).toBe("corner-0001");
		expect(tileAt(ground, 4, 3)).toBe("turn-w-upper");
		expect(tileAt(ground, 15, 4)).toBe("turn-e-lower");
		expect(tileAt(ground, 4, 10)).toBe("corner-1000");
		expect(tileAt(ground, 15, 10)).toBe("corner-0100");
	});

	test("goes on with the same frame from one room of a home to the next", () => {
		let rooms = createHomeOf("mansion");
		let lay = (id: number) =>
			layRoom(rooms[id]!, { place: "home", seed: 7, floor: 0, posts: [] }).ground;
		for (let column of [13, 16]) {
			let along = [0, 1].map((row) => tileAt(lay(0), column, row));
			expect(new Set([...along, tileAt(lay(3), column, 11)]).size).toBe(1);
		}
		expect(tileAt(lay(0), 0, 8)).toBe("wall-2200");
		expect(tileAt(lay(1), 19, 8)).toBe("wall-2002");
	});

	test("closes the end of a wall at home with one band from side to side", () => {
		let end = (name: string, from: number) =>
			HOME_TILES[name]!.slice(-5).map((row) => [...new Set(row.slice(from, from + 24))].join(""));
		expect(end("wall-0210", 0)).toEqual(["U", "U", "T", "T", "0"]);
		expect(end("wall-0012", 8)).toEqual(["U", "U", "T", "T", "0"]);
	});

	test("frames a door in the far wall on both sides", () => {
		let room = createFloor(7).find((one) => one.doors.up !== undefined)!;
		let { ground } = layRoom(room, { place: "floor", seed: 7, floor: 1 });

		expect(tileAt(ground, 8, 1)).toBe("jamb-e-upper");
		expect(tileAt(ground, 11, 2)).toBe("jamb-w-lower");
	});
});

test("the map knows the visited rooms and the ones behind their doors", () => {
	let room = (id: number, visited: boolean, doors: Room["doors"]) =>
		({ ...createHome(), id, visited, doors }) satisfies Room;
	let rooms = [
		room(0, true, { right: 1 }),
		room(1, false, { left: 0, right: 2 }),
		room(2, false, { left: 1 }),
	];

	expect(knownRooms(rooms).map(({ id }) => id)).toEqual([0, 1]);
});

test("a light far away stays hidden, and grows to its whole size as the character comes close", () => {
	for (let kind of ["crystal", "fire"] as const) {
		expect(kindle(kind, 200)).toBe(0);
		expect(kindle(kind, 20)).toBe(1);
		expect(kindle(kind, 90)).toBeGreaterThan(0);
		expect(kindle(kind, 90)).toBeLessThan(1);
	}
});
