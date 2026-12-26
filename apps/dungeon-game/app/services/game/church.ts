/**
 * The church of the town: a long nave with the gods along both sides, turned to the aisle between them,
 * and at its far end an altar of no god. Its measures are read by the rules and by its drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fixture, GodId, Room, Vector } from "./types";

import { GODS } from "./types";
import { TILE } from "./world/geometry";

/** The side of the nave a statue stands on. */
export type Wing = "left" | "right";

/**
 * The gods of each wing from the door to the far end. A god never changes place, so whoever plays again
 * finds theirs where it was, and the next ones stand further in: the nave is as long as its last pair asks.
 */
const PLACES: Readonly<Record<GodId, readonly [wing: Wing, pair: number]>> = {
	tyr: ["left", 0],
	neith: ["left", 1],
	kagutsuchi: ["left", 2],
	athena: ["left", 3],
	thor: ["left", 4],
	hermes: ["right", 0],
	pollux: ["right", 1],
	skadi: ["right", 2],
	illapa: ["right", 3],
	hecate: ["right", 4],
	shu: ["left", 5],
	pachamama: ["right", 5],
	amaterasu: ["left", 6],
	morrigan: ["right", 6],
	hades: ["right", 7],
	ogun: ["left", 7],
	cernunnos: ["left", 8],
	odin: ["right", 8],
	loki: ["left", 9],
	hephaestus: ["right", 9],
};

/** The rows from one pair of statues to the next, and the ones the nave needs besides them. */
const ROWS = { apart: 6, besides: 10 } as const;

/** What the length of the nave decides, in tiles. */
export interface Nave {
	rows: number;
	/** The row each pair of statues stands on, from the door to the far end. */
	pairs: ReadonlyArray<number>;
	/** The row of each pair of columns, halfway between two pairs of statues. */
	columns: ReadonlyArray<number>;
}

/** The nave with room for some pairs of statues, always the same around each one and at both ends. */
export function naveOf(count: number): Nave {
	let rows = ROWS.besides + ROWS.apart * count;
	let every = (first: number) =>
		Array.from({ length: count }, (_, pair) => first - pair * ROWS.apart);
	return { rows, pairs: every(rows - 7), columns: every(rows - 4) };
}

const NAVE = naveOf(1 + Math.max(...Object.values(PLACES).map(([, pair]) => pair)));

/** The size of the nave in tiles: some seven seconds running from end to end, and wider than a room. */
const SIZE = { columns: 26, rows: NAVE.rows } as const;

/** The rows of floor, from under the far wall to before the door, and its columns between the side walls. */
const FLOOR = { from: 4, to: SIZE.rows - 3, left: 2, right: SIZE.columns - 3 } as const;

/** The row each pair of statues stands on, from the door to the far end. */
export const PAIRS = NAVE.pairs;

/** The row of each pair of columns, halfway between two pairs of statues. */
export const COLUMN_ROWS = NAVE.columns;

/** The tiles of the step under a statue, whose last row is the one of its pair. */
export const DAIS = { columns: 4, rows: 2 } as const;

/**
 * The tile of each wing's columns, which flank the middle of the aisle, and the first one its statues stand on. A side
 * aisle runs between them and the wall, so everybody can walk around a statue.
 */
export const WINGS: Readonly<Record<Wing, { column: number; dais: number }>> = {
	left: { column: 9, dais: 5 },
	right: { column: 16, dais: 17 },
};

/** The columns and the row of the altar at the far end, and the stands with candles beside it. */
export const FAR_ALTAR = { from: 11, to: 14, row: 5, stands: [9, 16] } as const;

/**
 * The tiles of the wall where the names of the dead are carved, at the far end between two windows.
 */
export const MEMORIAL = { column: 4, columns: 3, row: 2 } as const;

/** How far the foot of a statue is from where its altar is used, at the edge of the aisle, in units. */
const SET_BACK = 28;

/** The door of the church, in the middle of its lower wall. */
export const CHURCH_DOOR: Readonly<Vector> = {
	x: (SIZE.columns / 2) * TILE,
	y: (FLOOR.to + 1) * TILE,
};

/** Where the altar of a place is used from the aisle, by its foot. */
function altarAt(wing: Wing, pair: number): Vector {
	let edge = wing === "left" ? WINGS.left.dais + DAIS.columns : WINGS.right.dais;
	let inset = wing === "left" ? -4 : 4;
	return { x: edge * TILE + inset, y: (PAIRS[pair]! + 1) * TILE };
}

/** The altar of a god, with the side its statue looks to. */
function createAltar(god: GodId): Fixture {
	let [wing, pair] = PLACES[god];
	return { kind: "altar", god, faces: wing === "left" ? "right" : "left", ...altarAt(wing, pair) };
}

/** How far the foot of a statue is from the front of its step, which leaves room before it, in units. */
const FOREGROUND = 6;

/** Where the statue of an altar stands: on its step, away from the edges of it. */
export function statueSpot({ faces, x, y }: Pick<Fixture, "faces" | "x" | "y">): Vector {
	return { x: x + (faces === "right" ? -SET_BACK : SET_BACK), y: y - FOREGROUND };
}

/** The tiles of the nave: rock around it, and solid ground under statues, columns and the far altar. */
function layTiles(): string[] {
	let rows = Array.from({ length: SIZE.rows }, (_, row) => {
		let isFloor = row >= FLOOR.from && row <= FLOOR.to;
		return Array.from({ length: SIZE.columns }, (_, column): string =>
			isFloor && column >= FLOOR.left && column <= FLOOR.right ? "." : "#",
		);
	});
	for (let [wing, pair] of Object.values(PLACES)) {
		let { dais } = WINGS[wing];
		for (let back = 0; back < DAIS.rows; back++) {
			rows[PAIRS[pair]! - back]!.fill("x", dais, dais + DAIS.columns);
		}
	}
	for (let { column } of Object.values(WINGS)) {
		for (let row of COLUMN_ROWS) rows[row]![column] = "x";
	}
	let { from, row, stands, to } = FAR_ALTAR;
	for (let column = from; column <= to; column++) {
		rows[row - 1]![column] = "x";
		rows[row]![column] = "x";
	}
	for (let column of stands) rows[row - 1]![column] = "x";
	return rows.map((tiles) => tiles.join(""));
}

/** The inside of the church: an altar for each god, the one of none, and the door back to the street. */
export function createChurch(): Room {
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: layTiles(),
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [
			...GODS.map(createAltar),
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
