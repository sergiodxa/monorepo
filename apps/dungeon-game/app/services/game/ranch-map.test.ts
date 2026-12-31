/**
 * The map of the town with the ranch open: what changes and what stays, with every home, so the field is always
 * whole, closed but for its gate, and joined to the streets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { HOME_STAGES } from "./economy/state";
import { standingOn } from "./movement";
import { FIELD, GATE, RANCH_PROPS } from "./ranch-map";
import { createTown, isInTheOpen, POSTS, PROP_COLUMNS, townMap } from "./town";

/** The places of the field, as `column,row`. */
const PLACES = Array.from({ length: FIELD.columns * FIELD.rows }, (_, index) => ({
	column: FIELD.column + (index % FIELD.columns),
	row: FIELD.row + Math.floor(index / FIELD.columns),
}));

/** The free ground that can be walked to from the main square, with some places closed. */
function reachable(tiles: ReadonlyArray<string>, closed: ReadonlySet<string> = new Set()) {
	let reached = new Set(["30,20"]);
	for (let place of reached) {
		let [x, y] = place.split(",").map(Number) as [number, number];
		for (let [across, down] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1],
		] as const) {
			let next = `${x + across},${y + down}`;
			if (tiles[y + down]?.[x + across] === "." && !closed.has(next)) reached.add(next);
		}
	}
	return reached;
}

describe.each(HOME_STAGES)("the town with the ranch and the %s", (stage) => {
	let { tiles } = createTown(stage, false, true);

	test("has no free ground out of reach", () => {
		let reached = reachable(tiles);
		let free = tiles.flatMap((row, y) =>
			Array.from(row).flatMap((tile, x) => (tile === "." ? [`${x},${y}`] : [])),
		);
		expect(free.filter((place) => !reached.has(place))).toEqual([]);
	});

	test("goes into the field by its gate alone", () => {
		let gate = Array.from({ length: GATE.columns }, (_, x) => `${GATE.column + x},${GATE.row}`);
		let reached = reachable(tiles, new Set(gate));
		expect(PLACES.filter(({ column, row }) => reached.has(`${column},${row}`))).toEqual([]);
	});

	test("changes nothing away from the ranch", () => {
		let before = createTown(stage).tiles;
		for (let [y, row] of tiles.entries()) {
			for (let x = 0; x < row.length; x++) {
				let isNear = x >= FIELD.column - 1 && x <= 59 && y >= FIELD.row && y <= GATE.row + 2;
				if (!isNear) expect(row[x], `${x},${y}`).toBe(before[y]![x]);
			}
		}
	});
});

test("the field has the workshop's place, and only its own things in it", () => {
	let map = townMap("room", false, true);
	expect(map.buildings.some(({ id }) => id === "workshop")).toBe(false);
	let taken = RANCH_PROPS.reduce((sum, { kind }) => sum + PROP_COLUMNS[kind], 0);
	let { tiles } = createTown("room", false, true);
	expect(PLACES.filter(({ column, row }) => tiles[row]![column] === ".")).toHaveLength(
		PLACES.length - taken,
	);
});

test("everybody's corner of the town is still in the open", () => {
	let room = createTown("room", false, true);
	for (let [id, { column, row }] of Object.entries(POSTS)) {
		expect(isInTheOpen(room, standingOn(column, row)), id).toBe(true);
	}
});
