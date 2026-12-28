/**
 * The church of the town, where the character wakes after a fall: one short room, with a statue of no god
 * in particular under the rose window and the altar with the potions before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "./types";

import { TILE } from "./world/geometry";

/** The size of the room in tiles, about a window of the game, so the statue is seen from the door. */
const SIZE = { columns: 22, rows: 15 } as const;

/** The rows of floor, from under the far wall to before the door, and its columns between the side walls. */
const FLOOR = { from: 4, to: SIZE.rows - 3, left: 2, right: SIZE.columns - 3 } as const;

/** The tiles of the step the statue stands on, against the far wall, by its first column and its last row. */
export const DAIS = { column: 9, columns: 4, row: 5, rows: 2 } as const;

/** The columns and the last row of the altar before the statue, and the stands with candles beside its step. */
export const FAR_ALTAR = { from: 9, to: 12, row: 7, stands: [8, 13] } as const;

/** The tiles where the columns of the room stand, clear of the carpet and of the walls. */
export const COLUMNS: ReadonlyArray<{ column: number; row: number }> = [5, 16].flatMap((column) =>
	[7, 11].map((row) => ({ column, row })),
);

/** The tiles of the wall where the names of the dead are carved, at the far end between two windows. */
export const MEMORIAL = { column: 4, columns: 3, row: 2 } as const;

/** The door of the church, in the middle of its lower wall. */
export const CHURCH_DOOR: Readonly<Vector> = {
	x: (SIZE.columns / 2) * TILE,
	y: (FLOOR.to + 1) * TILE,
};

/** Where the foot of the statue is, on its step and away from the edge of it. */
export const STATUE_SPOT: Readonly<Vector> = { x: CHURCH_DOOR.x, y: (DAIS.row + 1) * TILE - 6 };

/** Where the character wakes after a fall, on the carpet before the altar and its potions. */
export const BEFORE_STATUE: Readonly<Vector> = {
	x: CHURCH_DOOR.x,
	y: (FAR_ALTAR.row + 1) * TILE + 22,
};

/** Where people pray, both sides of the carpet by turns, so the way to the altar and to the door stays free. */
export const PRAYER_SPOTS: ReadonlyArray<Readonly<Vector>> = [28, 48].flatMap((away) =>
	[-1, 1].map((side) => ({ x: CHURCH_DOOR.x + side * 44, y: (FAR_ALTAR.row + 1) * TILE + away })),
);

/** The tiles of the room: rock around it, and solid ground under the statue, the altar and the columns. */
function layTiles(): string[] {
	let rows = Array.from({ length: SIZE.rows }, (_, row) => {
		let isFloor = row >= FLOOR.from && row <= FLOOR.to;
		return Array.from({ length: SIZE.columns }, (_, column): string =>
			isFloor && column >= FLOOR.left && column <= FLOOR.right ? "." : "#",
		);
	});
	for (let row = DAIS.row - DAIS.rows + 1; row <= DAIS.row; row++) {
		rows[row]!.fill("x", DAIS.column, DAIS.column + DAIS.columns);
		for (let column of FAR_ALTAR.stands) rows[row]![column] = "x";
	}
	for (let row = DAIS.row + 1; row <= FAR_ALTAR.row; row++) {
		rows[row]!.fill("x", FAR_ALTAR.from, FAR_ALTAR.to + 1);
	}
	for (let { column, row } of COLUMNS) rows[row]![column] = "x";
	return rows.map((tiles) => tiles.join(""));
}

/** The inside of the church: the altar before the statue, the memorial, and the door back to the street. */
export function createChurch(): Room {
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: layTiles(),
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [
			{ kind: "high-altar", x: CHURCH_DOOR.x, y: (FAR_ALTAR.row + 1) * TILE },
			{
				kind: "memorial",
				x: (MEMORIAL.column + MEMORIAL.columns / 2) * TILE,
				y: FLOOR.from * TILE,
			},
			{ kind: "door", building: "church", ...CHURCH_DOOR },
		],
		crystals: [],
		visited: true,
	};
}
