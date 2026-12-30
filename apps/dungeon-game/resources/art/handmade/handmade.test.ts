/**
 * Checks that the scenery of every room made by hand is drawn whole with the tiles of each style that can have it, on
 * the very tiles nobody can walk on, and that no crystal shines through it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { StyleId } from "~/app/services/game/world/types";

import { createFloor, TILE } from "~/app/services/game/floor";
import {
	HANDMADE_IDS,
	HANDMADE_OF,
	HANDMADE_PLANS,
	rebuildAs,
} from "~/app/services/game/world/handmade";
import { newWorld } from "~/app/services/game/world/memory";

import { layWorld } from "../strata/scene";

import { layHandmade, SCENERIES, withHandmade } from "./index";

/** Every style with the tiles its rooms made by hand add. */
const ADDED = Object.keys(HANDMADE_OF).map((style) => {
	let { palette, tiles } = withHandmade({ tiles: {}, palette: {} }, style as StyleId);
	return { palette, style: style as StyleId, tiles };
});

/** A common room, to make each of them of. */
const COMMON = createFloor(4, { floor: 2, world: newWorld({ seed: 4, run: "a" }) }).find(
	({ id, tiles, world }) => id > 0 && world?.kind === "combat" && tiles[0]!.length === 20,
)!;

describe("the scenery of the rooms made by hand", () => {
	test("every style has a drawing for all of it, with a color for each key", () => {
		for (let { palette, style, tiles } of ADDED) {
			for (let id of HANDMADE_OF[style]) {
				let { ground, stands } = layHandmade(id);
				let used = [...ground, ...stands.flatMap((stand) => stand.tiles)];

				expect(
					used.filter(({ tile }) => !Object.hasOwn(tiles, tile)),
					`${id} in ${style}`,
				).toEqual([]);
			}
			let keys = new Set(Object.values(tiles).flatMap((grid) => Array.from(grid.join(""))));
			keys.delete(".");
			expect([...keys].filter((key) => !Object.hasOwn(palette, key))).toEqual([]);
		}
	});

	test.each(HANDMADE_IDS)("what nobody can walk on in the %s has something drawn over it", (id) => {
		let { stands } = SCENERIES[id];
		for (let [row, line] of HANDMADE_PLANS[id].tiles.entries()) {
			for (let [column, sign] of Array.from(line).entries()) {
				if (sign !== "x") continue;
				let [x, y] = [column + 1, row + 3];
				let isCovered = stands.some(
					(prop) =>
						x >= prop.column &&
						x < prop.column + prop.columns &&
						y >= prop.row &&
						y < prop.row + prop.rows,
				);
				expect(isCovered, `${x} ${y}`).toBe(true);
			}
		}
		for (let prop of stands) {
			let foot = HANDMADE_PLANS[id].tiles[prop.row + prop.rows - 4]!;
			expect(foot.slice(prop.column - 1, prop.column - 1 + prop.columns)).toContain("x");
		}
	});

	test.each(HANDMADE_IDS)("the %s hides no floor but the row behind it", (id) => {
		let { tiles } = HANDMADE_PLANS[id];
		for (let { column, columns, row, rows } of SCENERIES[id].stands) {
			let isSolid = Array.from({ length: rows }, (_, index) => {
				let line = tiles[row + index - 3];
				return line === undefined || line.slice(column - 1, column - 1 + columns).includes("x");
			});
			expect(isSolid.slice(1).every(Boolean), `at ${column} ${row}`).toBe(true);
		}
	});

	test.each(HANDMADE_IDS)("no crystal of the wall is behind the %s", (id) => {
		let room = rebuildAs({ ...COMMON, world: COMMON.world! }, id);
		let { crystals } = layWorld(room, { floor: 2, place: "floor", seed: 4 });

		expect(crystals.length).toBeGreaterThan(0);
		for (let { from, to } of crystals) {
			for (let { column, columns, row, rows } of SCENERIES[id].stands) {
				let isApart =
					to.x <= column * TILE ||
					from.x >= (column + columns) * TILE ||
					to.y <= row * TILE ||
					from.y >= (row + rows) * TILE;
				expect(isApart).toBe(true);
			}
		}
	});
});
