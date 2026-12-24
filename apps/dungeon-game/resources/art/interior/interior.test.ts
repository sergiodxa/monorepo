/**
 * Checks the furniture of the Guild, the smith, the shop and the church: every tile is whole and has its colors,
 * every piece named exists, the counters end on the same row, and everything stays inside of the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createChurch, isSolid, SCREEN, TILE } from "~/app/services/game/floor";

import { layRoom } from "../layout";
import { TILE as CELL } from "../sketch";
import { DUNGEON_TILES, HOME_TILES } from "../tiles";
import { TOWN_PALETTE } from "../town/palette";

import type { Trade } from "./tiles";

import { CHURCH_PALETTE, SUNBEAM_COLORS } from "./church";
import { INTERIOR_PALETTES } from "./colors";
import { layChurch, layInterior } from "./layout";
import { INTERIOR_TILES } from "./tiles";

const TRADES: ReadonlyArray<Trade> = ["guild", "smith", "shop"];

/** The keys of some tiles that have no color. */
function uncolored(tiles: Readonly<Record<string, ReadonlyArray<string>>>, palette: object) {
	let keys = new Set(Object.values(tiles).flatMap((grid) => Array.from(grid.join(""))));
	return [...keys].filter((key) => key !== "." && !(key in palette));
}

describe("the furniture of the trades", () => {
	test("every tile is a whole square with a color for each key", () => {
		for (let [name, grid] of Object.entries(INTERIOR_TILES)) {
			expect(grid, name).toHaveLength(CELL);
			for (let row of grid) expect(row, name).toHaveLength(CELL);
		}
		expect(uncolored(INTERIOR_TILES, { ...TOWN_PALETTE, ...SUNBEAM_COLORS })).toEqual([]);
	});

	test("the walls and the floor of every room have all their colors", () => {
		expect(uncolored(HOME_TILES, INTERIOR_PALETTES.guild)).toEqual([]);
		expect(uncolored(HOME_TILES, INTERIOR_PALETTES.shop)).toEqual([]);
		expect(uncolored(DUNGEON_TILES, INTERIOR_PALETTES.smith)).toEqual([]);
	});

	test.each(TRADES)("%s only names tiles that exist, inside of the room", (trade) => {
		let { flat, standing } = layInterior(trade);
		expect(standing.every(({ tiles }) => tiles.length > 0)).toBe(true);
		for (let { tile, x, y } of [...flat, ...standing.flatMap(({ tiles }) => tiles)]) {
			expect(INTERIOR_TILES, tile).toHaveProperty(tile);
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x + TILE).toBeLessThanOrEqual(SCREEN.width);
			expect(y + TILE).toBeLessThanOrEqual(SCREEN.height);
		}
	});

	test.each(TRADES)("%s has its counter, a window, and nothing in the way to the door", (trade) => {
		let { flat, standing, windows } = layInterior(trade);
		let counter = standing.find(({ tiles }) =>
			tiles.some(({ tile }) => tile.startsWith(`counter-${trade}`)),
		);
		expect(counter?.foot).toBe(7 * TILE);
		expect(windows.length).toBeGreaterThan(0);
		expect(flat.length).toBeGreaterThan(0);
		let blocking = standing.filter(({ foot, tiles }) => {
			let isLow = foot > 7 * TILE;
			return isLow && tiles.some(({ x }) => x + TILE > 9 * TILE && x < 11 * TILE);
		});
		expect(blocking).toEqual([]);
	});
});

describe("the church", () => {
	test("its walls and its floor have all their colors", () => {
		expect(uncolored(DUNGEON_TILES, CHURCH_PALETTE)).toEqual([]);
	});

	test("its walls and its floor are whole from side to side", () => {
		let { ground } = layRoom(createChurch(), {
			building: "church",
			place: "interior",
			seed: 1,
			floor: 0,
		});

		expect(ground.filter(({ tile }) => DUNGEON_TILES[tile] === undefined)).toEqual([]);
	});

	test("only names tiles that exist, inside of the room", () => {
		let { tiles: rows } = createChurch();
		let [width, whole] = [rows[0]!.length * TILE, rows.length * TILE];
		let { flat, standing, sunbeams } = layChurch();
		let tiles = [...flat, ...sunbeams, ...standing.flatMap((piece) => piece.tiles)];

		expect(standing.every((piece) => piece.tiles.length > 0)).toBe(true);
		for (let { tile, x, y } of tiles) {
			expect(INTERIOR_TILES, tile).toHaveProperty(tile);
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x + TILE).toBeLessThanOrEqual(width);
			expect(y).toBeGreaterThanOrEqual(0);
			expect(y + TILE).toBeLessThanOrEqual(whole);
		}
	});

	test("what stands is on solid ground, so nobody walks through it", () => {
		let room = createChurch();

		for (let { foot, tiles } of layChurch().standing) {
			for (let { x } of tiles) expect(isSolid(room, x + TILE / 2, foot - 8)).toBe(true);
		}
	});
});
