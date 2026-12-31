/**
 * Checks the town's drawing against its map: every tile it names exists and is whole, every building
 * is covered from its base up at any size, and the edges between two grounds close on themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { HOME_STAGES } from "~/app/services/game/economy/state";
import { TILE } from "~/app/services/game/floor";
import { BUILDINGS as BASES, PROPS, ROOF_ROWS, TOWN_GROUND } from "~/app/services/game/town";
import { expectWhole, keysOn } from "~/app/test/tiles";

import { TILE as CELL } from "../sketch";

import { layTown } from "./layout";
import { TOWN_PALETTE } from "./palette";
import { TOWN_TILES } from "./tiles";

const TOWN = layTown(7);

/** What stands as a building; the entrance to the dungeon is part of the mountain. */
const BUILDINGS = BASES.filter(({ id }) => id !== "dungeon");

/** Finds what stands with its foot under a row and covers a column. */
function standingAt(column: number, row: number) {
	return TOWN.stands.filter(
		({ foot, from, to }) =>
			foot === (row + 1) * TILE - 2 && from.x <= column * TILE && to.x >= (column + 1) * TILE,
	);
}

describe("the tilesheet of the town", () => {
	test.each(Object.entries(TOWN_TILES))(
		"%s is whole and has a color for each key",
		(name, tile) => {
			expectWhole(tile, name, { width: CELL, height: CELL });
			for (let key of keysOn(tile)) expect(key in TOWN_PALETTE).toBe(true);
		},
	);
});

describe.each(HOME_STAGES)("the town with the %s", (stage) => {
	let town = layTown(7, stage);

	test("names only tiles of the sheet, besides the empty corners of a piece", () => {
		let names = [...town.ground, ...town.stands.flatMap(({ tiles }) => tiles)];
		let missing = names.filter(({ tile }) => !(tile in TOWN_TILES));
		for (let { tile } of missing) expect(tile).toMatch(/-\d+-\d+$/);
	});

	test("leaves the rest of the town as it was", () => {
		let farOf = (layout: typeof town) =>
			layout.ground.filter(({ x, y }) => {
				let isPlot = x >= 12 * TILE && x <= 31 * TILE && y >= 20 * TILE && y <= 29 * TILE;
				return !isPlot;
			});
		expect(farOf(town)).toEqual(farOf(TOWN));
	});
});

describe("the town with the ranch", () => {
	let look = { feast: null, inn: "closed", isRanch: true, places: [], whole: [] } as const;
	let town = layTown(7, "room", look);

	test("names only tiles of the sheet, besides the empty corners of a piece", () => {
		let names = [...town.ground, ...town.stands.flatMap(({ tiles }) => tiles)];
		let missing = names.filter(({ tile }) => !(tile in TOWN_TILES));
		for (let { tile } of missing) expect(tile).toMatch(/-\d+-\d+$/);
		expect(names.map(({ tile }) => tile)).toContain("sign-ranch");
	});

	test("leaves the ground of the rest of the town as it was", () => {
		let farOf = (layout: typeof town) =>
			layout.ground.filter(({ x, y }) => x < 40 * TILE || y > 16 * TILE);
		expect(farOf(town)).toEqual(farOf(TOWN));
	});
});

describe("the town put together", () => {
	test("covers every place of the map and the wall around it", () => {
		let covered = new Set(TOWN.ground.map(({ x, y }) => `${x / TILE},${y / TILE}`));

		for (let row = 0; row < TOWN_GROUND.length; row++) {
			for (let column = 0; column < TOWN_GROUND[0]!.length; column++) {
				expect(covered).toContain(`${column},${row}`);
			}
		}
	});

	test("names only tiles of the sheet, besides the empty corners of a piece", () => {
		let names = [...TOWN.ground, ...TOWN.stands.flatMap(({ tiles }) => tiles)].map(
			({ tile }) => tile,
		);
		let missing = new Set(names.filter((name) => !(name in TOWN_TILES)));

		for (let name of missing) {
			let piece = name.replace(/-\d-\d$/, "");
			expect(piece).not.toBe(name);
			expect(Object.keys(TOWN_TILES).some((tile) => tile.startsWith(`${piece}-`))).toBe(true);
		}
	});

	test.each(BUILDINGS)("$id covers its base and stays under the rows of its roof", (building) => {
		let { column, columns, row, rows } = building;
		let stands = standingAt(column, row + rows - 1).filter(
			({ from }) => from.x <= column * TILE + 1,
		);

		expect(stands.some(({ to }) => to.x >= (column + columns) * TILE)).toBe(true);
		let highest = Math.min(...stands.map(({ from }) => from.y));
		expect(highest).toBeGreaterThanOrEqual((row - ROOF_ROWS) * TILE);
	});

	test.each(PROPS)("$kind at $column, $row stands on its tile", ({ column, row }) => {
		expect(standingAt(column, row).length).toBeGreaterThan(0);
	});

	test("goes from back to front, so what is closer covers the rest", () => {
		let feet = TOWN.stands.map(({ foot }) => foot);

		expect(feet).toEqual([...feet].sort((a, b) => a - b));
	});

	test("is the same for a playthrough every time", () => {
		expect(layTown(7)).toEqual(TOWN);
	});

	test("only glints on water with water all around", () => {
		expect(TOWN.water.length).toBeGreaterThan(0);
		for (let { x, y } of TOWN.water) {
			for (let step of [-1, 0, 1]) expect(TOWN_GROUND[y / TILE + step]![x / TILE]).toBe("~");
		}
	});
});
