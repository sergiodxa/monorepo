/**
 * The town as data: its ground, its buildings, what stands in its streets and who walks them, all
 * measured in tiles. The room the character walks through is built from it, and so is the picture, so
 * both always agree on what is solid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "./economy/state";
import type { Building, Fixture, Prop, PropKind, Room, Townsperson, Vector } from "./types";

import { isSolid, TILE } from "./floor";
import { stageOf } from "./homes";
import { FEAST_POLES, FEAST_TABLES } from "./neighborhood/square";
import { isInField, RANCH_PROPS, withRanch } from "./ranch-map";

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
	"^^^^,,,,,,,,,,,,^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^,,,,,,,,,,^^^^",
	"##,,,,,,,,T,,,,,,,,,,,,^^^^^^^^^^^^^^^^,,,,,,,,,,ff,,,,,,,,,##",
	"##,,,:::,,,f,,,,,,,,,,,,,_____________,,,,,,,,,,,,,:::,,,,,,##",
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
	"##,,,,,,=======,=======,,f,f,,...,,,,,,,,,,,::,,,::::,,::,,f##",
	"##,f,T,,=%%%%%%%%%%%%%=,T,,,,,...::::::::::::::::::::::::,,,##",
	"##,,,f,,=%%%%%%%%%%%%%=,,,f,,,...::::::::::::::::::::::::,,,##",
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
	{ id: "inn", column: 48, row: 33, columns: 7, rows: 3, door: 51 },
	{ id: "workshop", column: 50, row: 7, columns: 8, rows: 3, door: 52 },
	{ id: "bank", column: 53, row: 15, columns: 7, rows: 4, door: 56 },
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
	{ kind: "apple-tree", column: 39, row: 35 },
	{ kind: "apple-tree", column: 42, row: 35 },
	{ kind: "clothesline", column: 16, row: 31 },
	{ kind: "clothesline", column: 23, row: 31 },
	{ kind: "bench", column: 20, row: 31 },
	{ kind: "barrel", column: 26, row: 31 },
	{ kind: "crate", column: 34, row: 32 },
	{ kind: "barrel", column: 34, row: 33 },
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
	{ kind: "lamp", column: 29, row: 33 },
	{ kind: "lamp", column: 13, row: 19 },
	{ kind: "bench", column: 12, row: 18 },
	{ kind: "lamp", column: 49, row: 18 },
	{ kind: "sign", column: 49, row: 14 },
	{ kind: "bench", column: 48, row: 28 },
	{ kind: "bench", column: 53, row: 28 },
	{ kind: "lamp", column: 54, row: 26 },
	{ kind: "barrel", column: 9, row: 9 },
	{ kind: "barrel", column: 8, row: 31 },
	{ kind: "lamp", column: 13, row: 31 },
	{ kind: "lamp", column: 46, row: 34 },
	{ kind: "barrel", column: 47, row: 35 },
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
	hay: 1,
	trough: 2,
	scarecrow: 1,
	"feast-pole": 1,
	"feast-table": 3,
};

/** Something in a yard, by its tile from the yard's upper left corner. */
export interface YardPiece extends Vector {
	kind: "dummy" | "barrel" | "rack";
	/** The tiles it takes, from its own to the right. */
	columns: number;
}

/** The yard at the right of a home, with a fence around it and a way in by its lower left corner. */
export interface Yard {
	columns: number;
	rows: number;
	pieces: ReadonlyArray<YardPiece>;
}

/** A home from the street: its building, and its yard once it has one. */
export interface Lot {
	building: Building;
	yard: Yard | null;
}

/** The character's home at each stage. All of them share the plot of the first one, down to the street. */
export const HOME_LOTS: Readonly<Record<HomeStage, Lot>> = {
	room: { building: BUILDINGS.find(({ id }) => id === "home")!, yard: null },
	cottage: {
		building: { id: "home", column: 19, row: 25, columns: 7, rows: 3, door: 21 },
		yard: { columns: 4, rows: 4, pieces: [{ kind: "dummy", x: 1, y: 2, columns: 1 }] },
	},
	house: {
		building: { id: "home", column: 18, row: 25, columns: 8, rows: 3, door: 20 },
		yard: {
			columns: 4,
			rows: 5,
			pieces: [
				{ kind: "barrel", x: 2, y: 1, columns: 1 },
				{ kind: "dummy", x: 1, y: 3, columns: 1 },
			],
		},
	},
	"large-house": {
		building: { id: "home", column: 15, row: 24, columns: 9, rows: 4, door: 19 },
		yard: {
			columns: 6,
			rows: 4,
			pieces: [
				{ kind: "rack", x: 3, y: 1, columns: 2 },
				{ kind: "dummy", x: 1, y: 2, columns: 1 },
				{ kind: "barrel", x: 4, y: 2, columns: 1 },
			],
		},
	},
	mansion: {
		building: { id: "home", column: 13, row: 24, columns: 13, rows: 4, door: 19 },
		yard: {
			columns: 4,
			rows: 6,
			pieces: [
				{ kind: "rack", x: 0, y: 1, columns: 2 },
				{ kind: "barrel", x: 2, y: 1, columns: 1 },
				{ kind: "dummy", x: 1, y: 4, columns: 1 },
			],
		},
	},
};

/** The upper left corner of a home's yard, in tiles, which ends on the same row as its building. */
export function yardCorner({ building, yard }: Lot): { column: number; row: number } {
	let { column, columns, row, rows } = building;
	return { column: column + columns, row: row + rows - (yard?.rows ?? rows) };
}

/** The tiles a home's yard takes up in the town, or null when the home has none. */
export function yardAt(
	stage: HomeStage,
): { column: number; row: number; columns: number; rows: number } | null {
	let lot = HOME_LOTS[stage];
	if (lot.yard === undefined || lot.yard === null) return null;
	let { columns, rows } = lot.yard;
	return { ...yardCorner(lot), columns, rows };
}

/** Whether the fence of a yard goes through one of its tiles. */
export function isYardFence({ columns, rows }: Yard, { x, y }: Vector): boolean {
	if (x < 0 || y < 0 || x >= columns || y >= rows) return false;
	return x === columns - 1 || y === 0 || (y === rows - 1 && x > 0);
}

/** Where the dummy of a home's yard stands, by its feet, or null when the home has no yard. */
export function dummySpot(stage: HomeStage): Vector | null {
	let lot = HOME_LOTS[stage];
	let dummy = lot.yard?.pieces.find(({ kind }) => kind === "dummy");
	if (dummy === undefined) return null;
	let { column, row } = yardCorner(lot);
	return { x: (column + dummy.x + 0.5) * TILE, y: (row + dummy.y + 1) * TILE };
}

/** The town as it is with one of the homes. */
export interface TownMap {
	stage: HomeStage;
	/** Whether the tables and the lanterns of the feast are out. */
	isFeast: boolean;
	/** Whether the ranch is where the workshop was. */
	isRanch: boolean;
	lot: Lot;
	ground: ReadonlyArray<string>;
	buildings: ReadonlyArray<Building>;
	props: ReadonlyArray<Prop>;
}

/** The last column of the plot of the homes, beside the street to the gate. */
const PLOT_END = 29;

/** The column a home's plot begins at when it takes the garden beside the borrowed room. */
const GARDEN = { from: 14, to: 17 } as const;

/** Clears the plot of a home of what grew in it, and brings the path to its door. */
function clearPlot({ building }: Lot): string[] {
	let { column, door, row, rows } = building;
	let foot = row + rows - 1;
	let from = column <= GARDEN.to ? Math.min(column, GARDEN.from) : column;
	return TOWN_GROUND.map((line, y) => {
		if (y < row - ROOF_ROWS || y > foot) return line;
		return Array.from(line, (ground, x) => {
			if (y === foot && Math.abs(x - door) <= 1) return ".";
			if (x < from || x > PLOT_END) return ground;
			return y === foot || "=%T".includes(ground) ? "," : ground;
		}).join("");
	});
}

/** A day without a feast, before the first animal is found. */
const COMMON = { isFeast: false, isRanch: false } as const;

/** Builds the map with one of the homes; what stood where the home or its yard is now is gone. */
function drawMap(stage: HomeStage): TownMap {
	let lot = HOME_LOTS[stage];
	if (stage === "room") {
		return { ...COMMON, stage, lot, ground: TOWN_GROUND, buildings: BUILDINGS, props: PROPS };
	}
	let { building, yard } = lot;
	let corner = yardCorner(lot);
	let boxes = [
		{ ...building, row: building.row - ROOF_ROWS, rows: building.rows + ROOF_ROWS },
		{ ...corner, columns: yard?.columns ?? 0, rows: yard?.rows ?? 0 },
	];
	let isTaken = ({ column, kind, row }: Prop) =>
		boxes.some(
			(box) =>
				column < box.column + box.columns &&
				column + PROP_COLUMNS[kind] > box.column &&
				row >= box.row &&
				row < box.row + box.rows,
		);
	return {
		...COMMON,
		stage,
		lot,
		ground: clearPlot(lot),
		buildings: BUILDINGS.map((one) => (one.id === "home" ? building : one)),
		props: PROPS.filter((prop) => !isTaken(prop)),
	};
}

/** The map with the ranch in the place of the workshop. */
function openRanch(map: TownMap): TownMap {
	return {
		...map,
		isRanch: true,
		ground: withRanch(map.ground),
		buildings: map.buildings.filter(({ id }) => id !== "workshop"),
		props: [...map.props, ...RANCH_PROPS],
	};
}

/** The maps already built. */
const MAPS = new Map<string, TownMap>();

/** What stands in the square on the day of the feast. */
const FEAST_PROPS: ReadonlyArray<Prop> = [
	...FEAST_POLES.map((at): Prop => ({ kind: "feast-pole", ...at })),
	...FEAST_TABLES.map((at): Prop => ({ kind: "feast-table", ...at })),
];

/** The town with one of the homes, on a common day or on the one of the feast, the same object every time. */
export function townMap(stage: HomeStage, isFeast = false, isRanch = false): TownMap {
	let key = `${stage}/${isFeast}/${isRanch}`;
	let map = MAPS.get(key);
	if (map !== undefined) return map;
	map = drawMap(stage);
	if (isFeast) map = { ...map, isFeast, props: [...map.props, ...FEAST_PROPS] };
	if (isRanch) map = openRanch(map);
	MAPS.set(key, map);
	return map;
}

/** Where each person of the town spends the day, in tiles. */
export const POSTS: Readonly<Record<Townsperson, { column: number; row: number }>> = {
	"neighbor-1": { column: 24, row: 20 },
	"neighbor-2": { column: 37, row: 29 },
	"neighbor-3": { column: 15, row: 30 },
	"neighbor-4": { column: 47, row: 22 },
	"neighbor-5": { column: 10, row: 21 },
	"neighbor-6": { column: 50, row: 13 },
	"neighbor-7": { column: 50, row: 17 },
	"neighbor-8": { column: 20, row: 19 },
	"adventurer-1": { column: 27, row: 12 },
	"adventurer-2": { column: 35, row: 12 },
	"adventurer-3": { column: 39, row: 15 },
	"adventurer-4": { column: 31, row: 18 },
	"adventurer-5": { column: 41, row: 20 },
	"adventurer-6": { column: 21, row: 12 },
	"adventurer-7": { column: 31, row: 28 },
	"adventurer-8": { column: 7, row: 12 },
	"adventurer-9": { column: 42, row: 14 },
	"adventurer-10": { column: 52, row: 21 },
	"adventurer-11": { column: 46, row: 32 },
	"adventurer-12": { column: 14, row: 14 },
	"adventurer-13": { column: 24, row: 34 },
	"adventurer-14": { column: 49, row: 20 },
	"adventurer-15": { column: 9, row: 27 },
	"adventurer-16": { column: 35, row: 23 },
	"adventurer-17": { column: 56, row: 29 },
	"adventurer-18": { column: 11, row: 37 },
	"adventurer-19": { column: 39, row: 38 },
	"adventurer-20": { column: 12, row: 6 },
	"adventurer-21": { column: 46, row: 23 },
};

/**
 * Where the board of notices is read, at the foot of its two posts. People leave it as free as a doorstep,
 * and it is far enough from the door of the Guild for each to have its own place.
 */
function boardSpot(props: ReadonlyArray<Prop>): Fixture[] {
	return props
		.filter(({ kind }) => kind === "notice-board")
		.map(({ column, kind, row }) => ({
			kind: "street-board",
			x: (column + PROP_COLUMNS[kind] / 2) * TILE,
			y: (row + 1) * TILE,
		}));
}

/** The space people leave free in front of a door, in pixels. */
const DOORSTEP = 40;

/** The ground a figure can walk on. */
const WALKABLE = new Set([",", ":", ".", "_", "-", "f", "%"]);

/** The ground the gatehouse rises over: the street shows there, and the character stops before it. */
const GATEHOUSE = { column: 28, columns: 8, row: 38, rows: 1 } as const;

/** Everything solid in the yard of a home: its fence, tile by tile, and what is in it. */
function yardBases(lot: Lot): Omit<Building, "id" | "door">[] {
	let { yard } = lot;
	if (yard === null) return [];
	let { column, row } = yardCorner(lot);
	let fence = Array.from({ length: yard.columns * yard.rows }, (_, index) => ({
		x: index % yard.columns,
		y: Math.floor(index / yard.columns),
		columns: 1,
	})).filter((place) => isYardFence(yard, place));
	return [...fence, ...yard.pieces].map(({ columns, x, y }) => ({
		column: column + x,
		row: row + y,
		columns,
		rows: 1,
	}));
}

/** Rows of tiles with everything solid marked, and the grounds left as a room's floor. */
function solidTiles({ buildings, ground: map, lot, props }: TownMap): string[] {
	let tiles = map.map((row) =>
		row.split("").map((ground) => {
			if (WALKABLE.has(ground)) return ".";
			return "^#G".includes(ground) ? "#" : "x";
		}),
	);
	let bases = [
		...buildings,
		GATEHOUSE,
		...yardBases(lot),
		...props.map((prop) => ({ ...prop, columns: PROP_COLUMNS[prop.kind], rows: 1 })),
	];
	for (let { column, columns, row, rows } of bases) {
		for (let y = row; y < row + rows; y++) tiles[y]!.fill("x", column, column + columns);
	}
	return tiles.map((row) => row.join(""));
}

/** Whether a point can hold a person in plain sight: on free ground, clear of roofs, of doors and of the animals. */
export function isInTheOpen(room: Room, { x, y }: Vector): boolean {
	if ([-6, 6].some((side) => isSolid(room, x + side, y) || isSolid(room, x + side, y - 7))) {
		return false;
	}
	if (room.isRanch === true && isInField({ x, y })) return false;
	let isBehind = townMap(stageOf(room), false, room.isRanch).buildings.some(
		({ column, columns, row }) => {
			let within = x > (column - 0.5) * TILE && x < (column + columns + 0.5) * TILE;
			return within && y > (row - ROOF_ROWS) * TILE && y < (row + 0.5) * TILE;
		},
	);
	return !isBehind && room.fixtures.every((one) => Math.hypot(one.x - x, one.y - y) > DOORSTEP);
}

/**
 * The whole town as one room, larger than the screen, with its doors and the way to the dungeon, as it
 * is with one of the homes, on a common day or on the one of the feast, with the ranch once there is one.
 */
export function createTown(stage: HomeStage = "room", isFeast = false, isRanch = false): Room {
	let map = townMap(stage, isFeast, isRanch);
	let doors = map.buildings.map(({ id, door, row, rows }): Fixture => {
		let foot = { x: (door + 0.5) * TILE, y: (row + rows) * TILE };
		return id === "dungeon"
			? { kind: "dungeon", ...foot }
			: { kind: "door", building: id, ...foot };
	});
	return {
		id: 0,
		home: stage,
		isFeast,
		isRanch,
		at: { x: 0, y: 0 },
		tiles: solidTiles(map),
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [...doors, ...boardSpot(map.props)],
		crystals: [],
		visited: true,
	};
}
