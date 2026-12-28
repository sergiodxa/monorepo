/**
 * The buildings that the town can grow are complete: every tile they ask for is drawn with the colors of
 * the town, on their own ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { HOME_STAGES } from "~/app/services/game/economy/state";
import { TILE } from "~/app/services/game/floor";
import { BUILDINGS, HOME_LOTS, yardCorner } from "~/app/services/game/town";

import type { LotId } from "./homes";

import { layLot, layYard } from "./homes";
import { TOWN_PALETTE } from "./palette";
import { DUMMY_FRAMES, dummyFrame, SERVICE_TILES } from "./services";
import { TOWN_TILES } from "./tiles";

const TILES = TOWN_TILES;

/** The tiles of the larger pieces that are left out of the sheet, because nothing is drawn on them. */
function isEmptyCorner(tile: string): boolean {
	let piece = tile.replace(/-\d+-\d+$/, "");
	return piece !== tile && Object.keys(TILES).some((name) => name.startsWith(`${piece}-`));
}

test("the new tiles are whole and use the colors of the town", () => {
	for (let [name, grid] of Object.entries(SERVICE_TILES)) {
		expect(TOWN_TILES[name]).toBe(grid);
		expect(grid.every((row) => row.length === grid.length)).toBe(true);
		let keys = new Set(grid.join("").replaceAll(".", ""));
		expect([...keys].filter((key) => TOWN_PALETTE[key] === undefined)).toEqual([]);
	}
});

test.each(HOME_STAGES)("the yard of the %s is built from drawn tiles inside its fence", (stage) => {
	let lot = HOME_LOTS[stage];
	let { column, row } = yardCorner(lot);
	for (let moment = 0; moment < DUMMY_FRAMES; moment++) {
		for (let { tiles, to } of layYard(lot, moment)) {
			expect(tiles.filter(({ tile }) => !(tile in TILES) && !isEmptyCorner(tile))).toEqual([]);
			expect(to.x).toBeLessThanOrEqual((column + lot.yard!.columns) * TILE);
			expect(to.y).toBeLessThanOrEqual((row + lot.yard!.rows) * TILE);
		}
	}
});

test.each([
	...Object.entries(HOME_LOTS).flatMap(([id, { building }]) =>
		id === "room" ? [] : [[id as LotId, building] as const],
	),
	...BUILDINGS.flatMap((one) =>
		one.id === "bank" || one.id === "workshop" ? [[one.id, one] as const] : [],
	),
])("%s is built from drawn tiles on its own ground", (id, building) => {
	let { stand } = layLot(id, building);
	let missing = stand.tiles.filter(({ tile }) => !(tile in TILES) && !isEmptyCorner(tile));

	expect(missing).toEqual([]);
	expect(stand.to.y).toBeLessThanOrEqual((building.row + building.rows) * TILE);
	expect(stand.to.x).toBeLessThanOrEqual((building.column + building.columns + 1) * TILE);
});

test("every home is wider than the one before it, and its yard is never smaller", () => {
	let lots = HOME_STAGES.map((stage) => HOME_LOTS[stage]);
	let widths = lots.map(({ building }) => building.columns);
	let yards = lots.map(({ yard }) => (yard === null ? 0 : yard.columns * yard.rows));

	expect(widths).toEqual([...new Set(widths)].sort((a, b) => a - b));
	expect(yards).toEqual([...yards].sort((a, b) => a - b));
});

test("the dummy leans away from a blow from the side, and shakes with one from above or below", () => {
	let sway = (x: number, y: number) => [dummyFrame(1, { x, y }), dummyFrame(2, { x, y })];

	expect(dummyFrame(0, { x: 1, y: 0 })).toBe(0);
	expect(sway(1, 0.4)).toEqual([1, 2]);
	expect(sway(-1, 0.4)).toEqual([3, 4]);
	expect(sway(0.3, 1)).toEqual([4, 2]);
	expect(sway(0.3, -1)).toEqual([4, 2]);
	expect(dummyFrame(1, null)).toBe(4);
});
