/**
 * The town as data: its ground, its buildings, what stands in its streets and who walks them, all
 * measured in tiles. The room the character walks through is built from it, and so is the picture, so
 * both always agree on what is solid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building, Fixture, PersonId, Prop, PropKind, Room, Vector } from "./types";

import { isSolid, TILE } from "./floor";

/**
 * The ground: `,` grass, `:` dirt path, `.` cobbles, `_` the forecourt's paving, `-` its steps, `f`
 * flowers and `%` planted ground are walked on; `~` water, `^` the mountain, `#` the town's wall, `G`
 * its closed gate, `T` a tree and `=` fence are not.
 */
export const TOWN_GROUND: ReadonlyArray<string> = [
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
	"^^^^^^^^^,,,,^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^,,,^^^^^^^^^^^",
	"^^^^,,,,,,,,,,,,^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^,,,,,,,,,^^^^^",
	"##,,,,,,,,T,,,,,,,,,,,,^^^^^^^^^^^^^^^^,,,,,,,,,,ff,,,,,,,,,##",
	"##,,,:::,,,f,,,,,,,,,,,,,_____________,,,,,,,,,,,T,,,:::,,,,##",
	"##,,,:::,,f,,T,,,:::,,,,,_____________,,,,,,,,,,,,::::::,,f,##",
	"##f,,::::::::::::::::::::_____________,,,,...,,,,,::::::,,,f##",
	"##,f,::::::::::::::::::::_____________.........:::::,,,,,,,,##",
	"##,,,,,,,,,,,,::,,,,,f:::_____________.........:::::,,,,,Tf,##",
	"##ffT,,,T,,,,f::==,==,ff,_____________,ff,,,,,,,,,::,,,,,,,,##",
	"##,,,,,,,,,,,f::=%%%=,,T,-------------,,,T,======,::,,,,,,,,##",
	"##,,,,,,,,,,,,::=%%%=......................=%%%%,,::f,,,,,,,##",
	"##,f,,,,,,,,,,::=%%%=......................=%%%%=,::,f,,,,,,##",
	"##,,,,,,,,,,,,::=====......................======,::,,,...,,##",
	"##f,,,,...,,,,::,,,,,......................................,##",
	"##,,,,.....................................................,##",
	"##,,,,.....................................,,,,,,,,,f,,::,,,##",
	"##========,::,,,,,,,,,,,.............,,,,,,,,f,,,,,T,,,::===##",
	"##%%%%%%%,,::f====,,,,,,,,,,,.....f,,,,,,,,,T,,,~~~,,,,::=%%##",
	"##%%%%%%%=,::,=%%=,,T,,,,,,f,,...,,,,T,,T,,,,,f~~~~~~~,::=%%##",
	"##========,::,,%%=,,,,,,,f,,,,...,f,,,,,,,,,,,,~~~~~~~,::=%%##",
	"##,,,,,,,,f::,=%%=,,,,,,,Tf,,,...,,f,,,,,,,,,,,~~~~~~~,::,%%##",
	"##,,,,,,,,,::f====,,...,,,,,,,...,T,,,,...,,,,T,~~~~~,,::=%%##",
	"##,,T,,,,,,::::::::.........................::,,,,,T,,,::=%%##",
	"##,,,,,,,,,::::::::.........................::,,,,,,,,,::=%%##",
	"##,,,,,,,T,::,,,,,,,,f,,,,,,,,...,,,,,,,,,,,::f,,,,,,,f::===##",
	"##,,:::,,,,::,,,,,,,,,,,,,,,,,...,,,,f,,,f,,::,fT,,,,T,::,,,##",
	"##,,::::::::::::::::::::::::::...,,f,,,,,,,,::,,,,,,,,,::,,,##",
	"##,,::::::::::::::::::::::::::...,,,,,,,,,,,::,,,,,,,,,::,f,##",
	"##f,,,,,,f,,,,,,,,,,,,,,,,,,,,...,,,,f,,f,,,::,,,,,,,,,::,,,##",
	"##,,,,,,=======,=======,,f,f,,...,,,,,,,,,,,::,,,:::,,,::,,f##",
	"##,f,T,,=%%%%%%%%%%%%%=,T,,,,,...::::::::::::::::::::::::,,,##",
	"##,,,f,,=%%%%%%%%%%%%%=,,,fT,,...::::::::::::::::::::::::,,,##",
	"##,,,,f,===============,,,,,,,...,,,f,,,,ff,,,,,,,,f,,,,,f,,##",
	"##############################GGG#############################",
	"##############################GGG#############################",
	"##############################################################",
	"##############################################################",
	"##############################################################",
];

/** The buildings, by their solid base, and the rocky mound whose arch leads down to the dungeon. */
export const BUILDINGS: ReadonlyArray<Building> = [
	{ id: "home", column: 19, row: 25, columns: 5, rows: 3, door: 21 },
	{ id: "guild", column: 39, row: 8, columns: 9, rows: 4, door: 43 },
	{ id: "smith", column: 16, row: 8, columns: 7, rows: 3, door: 18 },
	{ id: "shop", column: 37, row: 25, columns: 7, rows: 3, door: 40 },
	{ id: "church", column: 5, row: 16, columns: 7, rows: 4, door: 8 },
	{ id: "house-1", column: 4, row: 7, columns: 5, rows: 3, door: 6 },
	{ id: "house-2", column: 48, row: 33, columns: 5, rows: 3, door: 50 },
	{ id: "house-3", column: 51, row: 7, columns: 6, rows: 3, door: 54 },
	{ id: "house-4", column: 54, row: 15, columns: 6, rows: 4, door: 56 },
	{ id: "house-5", column: 2, row: 29, columns: 6, rows: 3, door: 5 },
	{ id: "dungeon", column: 28, row: 7, columns: 7, rows: 2, door: 31 },
];

/** The rows a roof may cover above a base: no door, prop or person of the town waits behind one. */
export const ROOF_ROWS = 3;

/** What stands in the streets. */
export const PROPS: ReadonlyArray<Prop> = [
	{ kind: "brazier", column: 27, row: 10 },
	{ kind: "brazier", column: 35, row: 10 },
	{ kind: "column", column: 25, row: 9 },
	{ kind: "column", column: 37, row: 9 },
	{ kind: "column", column: 25, row: 11 },
	{ kind: "column", column: 37, row: 11 },
	{ kind: "statue", column: 25, row: 14 },
	{ kind: "statue", column: 37, row: 14 },
	{ kind: "scarecrow", column: 13, row: 37 },
	{ kind: "scarecrow", column: 5, row: 23 },
	{ kind: "apple-tree", column: 36, row: 32 },
	{ kind: "apple-tree", column: 39, row: 32 },
	{ kind: "apple-tree", column: 42, row: 32 },
	{ kind: "apple-tree", column: 36, row: 35 },
	{ kind: "apple-tree", column: 39, row: 35 },
	{ kind: "apple-tree", column: 42, row: 35 },
	{ kind: "clothesline", column: 16, row: 31 },
	{ kind: "clothesline", column: 23, row: 31 },
	{ kind: "bench", column: 20, row: 31 },
	{ kind: "barrel", column: 26, row: 31 },
	{ kind: "crate", column: 34, row: 34 },
	{ kind: "barrel", column: 34, row: 35 },
	{ kind: "well", column: 24, row: 18 },
	{ kind: "stall", column: 36, row: 18 },
	{ kind: "stall", column: 40, row: 17 },
	{ kind: "notice-board", column: 45, row: 12 },
	{ kind: "lamp", column: 21, row: 16 },
	{ kind: "lamp", column: 42, row: 21 },
	{ kind: "lamp", column: 26, row: 21 },
	{ kind: "lamp", column: 35, row: 21 },
	{ kind: "bench", column: 22, row: 21 },
	{ kind: "bench", column: 38, row: 21 },
	{ kind: "crate", column: 15, row: 10 },
	{ kind: "barrel", column: 23, row: 10 },
	{ kind: "barrel", column: 15, row: 9 },
	{ kind: "crate", column: 44, row: 27 },
	{ kind: "crate", column: 44, row: 26 },
	{ kind: "barrel", column: 36, row: 27 },
	{ kind: "barrel", column: 24, row: 27 },
	{ kind: "lamp", column: 29, row: 26 },
	{ kind: "lamp", column: 33, row: 31 },
	{ kind: "sign", column: 29, row: 30 },
	{ kind: "lamp", column: 29, row: 35 },
	{ kind: "lamp", column: 13, row: 19 },
	{ kind: "bench", column: 12, row: 18 },
	{ kind: "lamp", column: 49, row: 18 },
	{ kind: "sign", column: 49, row: 14 },
	{ kind: "bench", column: 48, row: 28 },
	{ kind: "bench", column: 53, row: 28 },
	{ kind: "lamp", column: 54, row: 26 },
	{ kind: "barrel", column: 9, row: 9 },
	{ kind: "crate", column: 57, row: 9 },
	{ kind: "barrel", column: 8, row: 31 },
	{ kind: "lamp", column: 13, row: 31 },
	{ kind: "lamp", column: 46, row: 34 },
	{ kind: "barrel", column: 53, row: 35 },
	{ kind: "lamp", column: 12, row: 13 },
	{ kind: "lamp", column: 18, row: 27 },
	{ kind: "crate", column: 23, row: 38 },
	{ kind: "barrel", column: 24, row: 38 },
];

/** The tiles each kind of prop takes, from its own to the right. */
export const PROP_COLUMNS: Readonly<Record<PropKind, number>> = {
	well: 2,
	lamp: 1,
	bench: 2,
	crate: 1,
	barrel: 1,
	stall: 3,
	sign: 1,
	"notice-board": 2,
	brazier: 1,
	column: 1,
	statue: 1,
	"apple-tree": 1,
	clothesline: 3,
	scarecrow: 1,
};

/** Where each person of the town spends the day, in tiles. */
export const POSTS: Readonly<Record<PersonId, { column: number; row: number }>> = {
	"neighbor-1": { column: 24, row: 20 },
	"neighbor-2": { column: 37, row: 29 },
	"neighbor-3": { column: 15, row: 30 },
	"neighbor-4": { column: 47, row: 22 },
	"neighbor-5": { column: 10, row: 21 },
	"neighbor-6": { column: 53, row: 12 },
	"adventurer-1": { column: 27, row: 12 },
	"adventurer-2": { column: 35, row: 12 },
	"adventurer-3": { column: 39, row: 15 },
};

/** The space people leave free in front of a door, in pixels. */
const DOORSTEP = 40;

/** The ground a figure can walk on. */
const WALKABLE = new Set([",", ":", ".", "_", "-", "f", "%"]);

/** The ground the gatehouse rises over: the street shows there, and the character stops before it. */
const GATEHOUSE = { column: 28, columns: 8, row: 38, rows: 1 } as const;

/** Rows of tiles with everything solid marked, and the grounds left as a room's floor. */
function solidTiles(): string[] {
	let tiles = TOWN_GROUND.map((row) =>
		row.split("").map((ground) => {
			if (WALKABLE.has(ground)) return ".";
			return "^#G".includes(ground) ? "#" : "x";
		}),
	);
	let bases = [
		...BUILDINGS,
		GATEHOUSE,
		...PROPS.map((prop) => ({ ...prop, columns: PROP_COLUMNS[prop.kind], rows: 1 })),
	];
	for (let { column, columns, row, rows } of bases) {
		for (let y = row; y < row + rows; y++) tiles[y]!.fill("x", column, column + columns);
	}
	return tiles.map((row) => row.join(""));
}

/** Whether a point can hold a person in plain sight: on free ground, clear of roofs and of doors. */
export function isInTheOpen(room: Room, { x, y }: Vector): boolean {
	if ([-6, 6].some((side) => isSolid(room, x + side, y) || isSolid(room, x + side, y - 7))) {
		return false;
	}
	let isBehind = BUILDINGS.some(({ column, columns, row }) => {
		let within = x > (column - 0.5) * TILE && x < (column + columns + 0.5) * TILE;
		return within && y > (row - ROOF_ROWS) * TILE && y < (row + 0.5) * TILE;
	});
	return !isBehind && room.fixtures.every((one) => Math.hypot(one.x - x, one.y - y) > DOORSTEP);
}

/** The whole town as one room, larger than the screen, with its doors and the way to the dungeon. */
export function createTown(): Room {
	let doors = BUILDINGS.map(({ id, door, row, rows }): Fixture => {
		let foot = { x: (door + 0.5) * TILE, y: (row + rows) * TILE };
		return id === "dungeon"
			? { kind: "dungeon", ...foot }
			: { kind: "door", building: id, ...foot };
	});
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: solidTiles(),
		doors: {},
		depth: 0,
		foes: [],
		fixtures: doors,
		crystals: [],
		visited: true,
	};
}
