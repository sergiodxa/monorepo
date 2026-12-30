/**
 * The rooms still to come: the home of the character at each stage, the bank, the workshop, the kitchen
 * and the barber's. Each one says its tiles, its colors, its furniture and where a person can use
 * something in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HomeStage } from "~/app/services/game/economy/state";
import type { CounterId, HomeRoomId } from "~/app/services/game/homes";
import type { GodId, Side, Vector } from "~/app/services/game/types";

import { ROOM, TILE } from "~/app/services/game/floor";

import type { Drawing } from "../item";
import type { Palette } from "../sprite";
import type { TileSet } from "../tiles";

import { GOD_STATUES, UNCARVED } from "../gods";
import { FULLNESS, SHELF_CORNER } from "../home";
import { HOME_PALETTE } from "../tiles";

import type { Furniture, Interior } from "./layout";

import { INTERIOR_PALETTES } from "./colors";
import { placePiece } from "./layout";

/** The rooms this module furnishes. */
export type RoomId = HomeRoomId | CounterId;

/** A piece that hangs or lies: its name and its upper left corner, in tiles. */
type Flat = readonly [name: string, column: number, row: number];

/** A piece that stands: also the row its foot ends on, and the ground it takes from its left side. */
type Standing = readonly [
	name: string,
	column: number,
	row: number,
	foot: number,
	columns: number,
	rows: number,
];

/** What a room is made of. Its floor goes from the first to the last column, down to the same last row. */
interface Plan {
	columns: readonly [first: number, last: number];
	/** The first row of floor, under the far wall. */
	top: number;
	/** The columns of the far wall where a beam shows, each on a stretch with nothing before it. */
	posts?: ReadonlyArray<number>;
	flat: ReadonlyArray<Flat>;
	standing: ReadonlyArray<Standing>;
	spots: Readonly<Partial<Record<Spot, Vector>>>;
}

/** Something a person uses in a room, by where its feet are or where one stands to use it. */
export type Spot = "bed" | "statue" | "chest" | "bookcase" | "counter" | "keeper";

/** The last row of floor of every room; the door to the street is in the middle of its lower wall. */
const BOTTOM = 9;

/** The pieces of a runner from the statue to the door. */
function layRunner(from: number): Flat[] {
	return Array.from({ length: BOTTOM - from + 1 }, (_, index): Flat => {
		let row = from + index;
		let end = row === BOTTOM ? "s" : "m";
		return [`runner-${index === 0 ? "n" : end}`, 9, row];
	});
}

/** The home or the building whose walls and floor have colors of their own. */
export type WallsId = Exclude<HomeStage, "room"> | CounterId;

/** The colors of the walls and the floor of each home, the same in all its rooms, and of each building. */
export const WALLS: Readonly<Record<WallsId, Palette>> = {
	cottage: {
		...HOME_PALETTE,
		A: "#f0f0d0",
		B: "#e2e4bc",
		C: "#d2d6a8",
		D: "#b4ba88",
		G: "#c2c894",
	},
	house: {
		...HOME_PALETTE,
		a: "#a46c44",
		b: "#bc8456",
		c: "#8e5a3a",
		d: "#643e2a",
		e: "#985f3e",
		f: "#cc9868",
		A: "#dce8f0",
		B: "#cad8e4",
		C: "#b6c8d8",
		D: "#94a8bc",
		E: "#6c8098",
		G: "#a8bace",
		H: "#9caec2",
		I: "#6c8098",
		J: "#54667e",
	},
	"large-house": {
		...HOME_PALETTE,
		a: "#8c5a3e",
		b: "#a26c4a",
		c: "#784a34",
		d: "#523026",
		e: "#825238",
		f: "#b47e58",
		A: "#d88a80",
		B: "#c47470",
		C: "#ac6064",
		D: "#8c4a54",
		E: "#643444",
		G: "#a45c62",
		H: "#96525a",
		I: "#643444",
		J: "#4c2838",
	},
	mansion: {
		...HOME_PALETTE,
		a: "#6e4a44",
		b: "#82584c",
		c: "#5c3c3a",
		d: "#3c262a",
		e: "#66443e",
		f: "#94685a",
		A: "#fff4d4",
		B: "#f4e2b4",
		C: "#e6cc94",
		D: "#c8a468",
		E: "#98744a",
		G: "#dcc088",
		H: "#ccac74",
		I: "#98744a",
		J: "#745438",
		T: "#f0cc68",
		U: "#b88434",
		V: "#7c5024",
	},
	bank: {
		...INTERIOR_PALETTES.guild,
		A: "#f0ecdc",
		B: "#e0dac6",
		C: "#ccc4ae",
		D: "#a89e8c",
		E: "#787068",
		G: "#bcb29e",
		H: "#aca290",
		I: "#787068",
		J: "#5c5654",
		T: "#f0cc68",
		U: "#b88434",
		V: "#7c5024",
	},
	workshop: {
		...HOME_PALETTE,
		a: "#a07850",
		b: "#b68c60",
		c: "#8a6442",
		d: "#604230",
		e: "#946c48",
		f: "#c8a074",
		A: "#e4c8a0",
		B: "#d4b48a",
		C: "#c09e76",
		D: "#a07e5c",
		E: "#745844",
		G: "#b0906a",
	},
	"house-1": {
		...HOME_PALETTE,
		a: "#b0744a",
		b: "#c68a5a",
		c: "#98623e",
		d: "#6c442e",
		e: "#a46a44",
		f: "#d8a070",
		A: "#fbe6b4",
		B: "#f0d498",
		C: "#e0bc7c",
		D: "#c0965c",
		E: "#8a6440",
		G: "#d0a86c",
	},
	"house-5": {
		...HOME_PALETTE,
		a: "#8c8494",
		b: "#a49cac",
		c: "#787080",
		d: "#544e60",
		e: "#827a8a",
		f: "#bcb4c4",
		A: "#d8f0e8",
		B: "#c4e2d8",
		C: "#aed0c6",
		D: "#8aaea8",
		E: "#5e8484",
		G: "#9cc0b8",
	},
};

/** The furniture of each room. */
const PLANS: Readonly<Record<RoomId, Plan>> = {
	cottage: {
		columns: [4, 15],
		top: 5,
		posts: [10],
		flat: [
			["window", 6.6, 3.1],
			["window", 11.4, 3.1],
			["rug", 8.12, 7],
		],
		standing: [
			["bed", 4.2, 5, 7, 2, 2],
			["shelf", 13.7, 4.2, 6, 1, 1],
			["chest", 11.8, 5, 6, 2, 1],
			["table", 12.6, 7, 9, 3, 2],
			["plant", 4.1, 8.6, 10, 1, 1],
		],
		spots: {
			bed: { x: 78, y: 108 },
			statue: { x: 160, y: 99 },
			chest: { x: 198, y: 104 },
			bookcase: { x: 227, y: 104 },
		},
	},
	house: {
		columns: [1, 15],
		top: 5,
		posts: [7],
		flat: [
			["window", 1.8, 3.1],
			["lantern-out", 8.1, 3.1],
			["lantern-out", 10.9, 3.1],
			["shield-blue", 14.4, 3.1],
			["dais", 9, 5.25],
			...layRunner(7),
		],
		standing: [
			["offering-w", 9, 5.2, 6, 1, 1],
			["offering-e", 10, 5.2, 6, 1, 1],
			["hearth", 4, 3, 6, 3, 1],
			["bookcase", 12, 3, 6, 2, 1],
			["table", 12, 7.2, 9, 3, 2],
			["plant", 1.1, 8.6, 10, 1, 1],
			["plant", 15.05, 8.6, 10, 1, 1],
		],
		spots: { statue: { x: 160, y: 95 }, bookcase: { x: 208, y: 104 } },
	},
	"house-bedroom": {
		columns: [6, 18],
		top: 5,
		posts: [10],
		flat: [
			["window", 11, 3.1],
			["lantern-out", 15.5, 3.1],
			["rug", 10.1, 7],
		],
		standing: [
			["bed", 6.2, 5, 7, 2, 2],
			["night-table", 8.1, 4.1, 6, 1, 1],
			["wardrobe", 13, 3, 6, 2, 1],
			["chest", 16, 5.1, 6, 1, 1],
			["sack", 17.8, 4, 6, 1, 1],
			["plant", 6.1, 8.6, 10, 1, 1],
			["crate", 18, 8, 10, 1, 1],
		],
		spots: { bed: { x: 110, y: 108 }, chest: { x: 266, y: 104 } },
	},
	"large-house": {
		columns: [1, 18],
		top: 5,
		posts: [15],
		flat: [
			["niche", 9, 3],
			["window", 1.8, 3.1],
			["window", 16.2, 3.1],
			["banner", 8.1, 3],
			["banner", 10.9, 3],
			["dais", 9, 5.25],
			...layRunner(7),
		],
		standing: [
			["offering-w", 9, 5.2, 6, 1, 1],
			["offering-e", 10, 5.2, 6, 1, 1],
			["candles", 7.6, 4, 6, 1, 1],
			["candles", 11.4, 4, 6, 1, 1],
			["hearth", 4, 3, 6, 3, 1],
			["bookcase", 13, 3, 6, 2, 1],
			["desk", 14, 8.2, 10, 3, 1],
			["bench", 3.4, 8.9, 10, 2, 1],
			["plant", 1.1, 8.6, 10, 1, 1],
			["plant", 18, 8.6, 10, 1, 1],
		],
		spots: { statue: { x: 160, y: 95 }, bookcase: { x: 224, y: 104 } },
	},
	"large-house-bedroom": {
		columns: [6, 18],
		top: 5,
		posts: [10],
		flat: [
			["window", 11, 3.1],
			["window", 15.2, 3.1],
			["rug", 11.1, 7],
		],
		standing: [
			["grand-bed", 6.1, 4.5, 8, 3, 3],
			["night-table", 9.1, 4.1, 6, 1, 1],
			["wardrobe", 13, 3, 6, 2, 1],
			["armor-stand", 17, 4.2, 6, 1, 1],
			["plant", 6.1, 8.6, 10, 1, 1],
			["plant", 18, 8.6, 10, 1, 1],
		],
		spots: { bed: { x: 121, y: 132 } },
	},
	"large-house-store": {
		columns: [1, 13],
		top: 5,
		posts: [6],
		flat: [
			["lantern-out", 5.4, 3.1],
			["blades", 7.9, 3],
			["mat-green", 4.4, 7],
		],
		standing: [
			["bottles", 2, 3, 6, 3, 1],
			["chest", 7, 5.1, 6, 1, 1],
			["flasks", 10, 3, 6, 3, 1],
			["armor-stand", 13, 4.2, 6, 1, 1],
			["table", 8, 7.2, 9, 3, 2],
			["barrel", 1, 8, 10, 1, 1],
			["crate-full", 2, 8, 10, 1, 1],
			["sack", 11, 8, 10, 1, 1],
			["crate", 12, 8, 10, 1, 1],
			["barrel", 13, 8, 10, 1, 1],
		],
		spots: { chest: { x: 122, y: 104 } },
	},
	mansion: {
		columns: [1, 18],
		top: 5,
		flat: [
			["bay", 8, 1.5],
			["glass", 3, 3],
			["glass", 5.6, 3],
			["glass", 12.4, 3],
			["glass", 16.8, 3],
			["dais", 9, 5.25],
			...layRunner(7),
			["sunbeam", 3, 5.6],
			["sunbeam", 5.6, 5.6],
			["sunbeam", 12.4, 5.6],
			["sunbeam", 16.8, 5.6],
		],
		standing: [
			["offering-w", 9, 5.2, 6, 1, 1],
			["offering-e", 10, 5.2, 6, 1, 1],
			["candles", 7.4, 4, 6, 1, 1],
			["candles", 11.6, 4, 6, 1, 1],
			["armor-stand", 13, 4.2, 6, 1, 1],
			["armor-stand", 16, 4.2, 6, 1, 1],
			["bench", 3.4, 8.9, 10, 2, 1],
			["bench", 14.6, 8.9, 10, 2, 1],
			["plant", 1.1, 4.6, 6, 1, 1],
			["plant", 18, 4.6, 6, 1, 1],
			["plant", 1.1, 8.6, 10, 1, 1],
			["plant", 18, 8.6, 10, 1, 1],
		],
		spots: { statue: { x: 160, y: 95 } },
	},
	"mansion-bedroom": {
		columns: [5, 18],
		top: 5,
		flat: [
			["glass", 15.3, 3],
			["glass", 16.8, 3],
			["rug", 11.1, 7],
			["sunbeam", 15.3, 5.6],
			["sunbeam", 16.8, 5.6],
		],
		standing: [
			["grand-bed", 5.1, 4.5, 8, 3, 3],
			["night-table", 8.1, 4.1, 6, 1, 1],
			["wardrobe", 9.5, 3, 6, 2, 1],
			["hearth", 12, 3, 6, 3, 1],
			["plant", 5.1, 8.6, 10, 1, 1],
			["plant", 18, 4.6, 6, 1, 1],
			["plant", 18, 8.6, 10, 1, 1],
		],
		spots: { bed: { x: 105, y: 132 } },
	},
	"mansion-store": {
		columns: [1, 16],
		top: 5,
		posts: [10],
		flat: [
			["shield-wood", 6.6, 3.1],
			["blades", 7.95, 3],
			["lantern-out", 11.9, 3.1],
			["mat-red", 6.9, 7],
		],
		standing: [
			["bottles", 2, 3, 6, 3, 1],
			["armor-stand", 6, 4.2, 6, 1, 1],
			["chest", 8, 5.1, 6, 1, 1],
			["coins", 9.2, 5.1, 6, 1, 1],
			["armor-stand", 11, 4.2, 6, 1, 1],
			["flasks", 13, 3, 6, 3, 1],
			["barrel", 1, 8, 10, 1, 1],
			["crate-full", 2, 8, 10, 1, 1],
			["sack", 13, 8, 10, 1, 1],
			["crate-full", 14, 8, 10, 1, 1],
			["crate", 15, 8, 10, 1, 1],
			["barrel", 16, 8, 10, 1, 1],
		],
		spots: { chest: { x: 138, y: 104 } },
	},
	"mansion-study": {
		columns: [2, 17],
		top: 5,
		posts: [6],
		flat: [
			["map", 12.4, 3],
			["glass", 15.2, 3],
			["mat-red", 8.5, 7],
			["sunbeam", 15.2, 5.6],
		],
		standing: [
			["hearth", 3, 3, 6, 3, 1],
			["candles", 7, 4, 6, 1, 1],
			["bookcase", 8, 3, 6, 2, 1],
			["bookcase", 10, 3, 6, 2, 1],
			["globe", 12, 4.2, 6, 1, 1],
			["desk", 3, 7.3, 9, 3, 1],
			["plant", 17, 4.6, 6, 1, 1],
			["plant", 2.1, 8.6, 10, 1, 1],
			["plant", 17, 8.6, 10, 1, 1],
		],
		spots: { bookcase: { x: 160, y: 104 } },
	},
	bank: {
		columns: [3, 16],
		top: 4,
		flat: [
			["vault", 9, 1.95],
			["banner", 7.4, 2],
			["banner", 11.6, 2],
			["window", 5.2, 2.1],
			["window", 12.8, 2.1],
			...layRunner(7),
		],
		standing: [
			["papers", 3.1, 2, 5, 2, 1],
			["chest", 12.4, 4, 5, 2, 1],
			["sack", 14.6, 3, 5, 1, 1],
			["sack", 15.6, 3.1, 5, 1, 1],
			["plant", 3.1, 8.6, 10, 1, 1],
			["plant", 16, 8.6, 10, 1, 1],
			["bench", 3.4, 6.9, 8, 2, 1],
			["bench", 14.6, 6.9, 8, 2, 1],
		],
		spots: { counter: { x: 160, y: 104 }, keeper: { x: 160, y: 90 } },
	},
	workshop: {
		columns: [3, 16],
		top: 4,
		flat: [
			["window", 9.2, 2.1],
			["tools", 5.3, 2.2],
			["herbs", 11.2, 2.1],
			["lantern-out", 8.3, 2.1],
			["mat-red", 8.5, 7],
		],
		standing: [
			["hearth", 13, 2, 5, 3, 1],
			["loom", 3.1, 2.1, 5, 2, 1],
			["workbench", 3.3, 7.6, 10, 3, 1],
			["armor-stand", 6.4, 8, 10, 1, 1],
			["anvil", 13, 6, 8, 2, 1],
			["crate-full", 16, 7, 9, 1, 1],
			["barrel", 16, 8, 10, 1, 1],
			["sack", 15, 8, 10, 1, 1],
		],
		spots: { counter: { x: 160, y: 104 }, keeper: { x: 160, y: 90 } },
	},
	"house-1": {
		columns: [3, 16],
		top: 4,
		flat: [
			["window", 9, 2.1],
			["herbs", 7.6, 2.1],
			["herbs", 11.2, 2.1],
			["mat-green", 8.5, 7],
		],
		standing: [
			["hearth", 13, 2, 5, 3, 1],
			["bottles", 3.1, 2, 5, 3, 1],
			["table", 3.2, 7, 9, 2, 2],
			["table", 14.6, 7, 9, 2, 2],
			["sack", 6, 3.4, 5, 1, 1],
			["barrel", 3, 5, 6, 1, 1],
		],
		spots: { counter: { x: 160, y: 104 }, keeper: { x: 160, y: 90 } },
	},
	"house-5": {
		columns: [3, 16],
		top: 4,
		flat: [
			["mirror", 4, 2.3],
			["mirror", 14, 2.3],
			["window", 7.2, 2.1],
			["window", 10.8, 2.1],
			["lantern-out", 9.5, 2.1],
			["mat-red", 8.5, 7],
		],
		standing: [
			["barber-chair", 4.5, 4.6, 6, 1, 1],
			["barber-chair", 14.5, 4.6, 6, 1, 1],
			["plant", 3.1, 8.6, 10, 1, 1],
			["plant", 16, 8.6, 10, 1, 1],
			["bench", 14.6, 6.9, 8, 2, 1],
		],
		spots: { counter: { x: 160, y: 104 }, keeper: { x: 160, y: 90 } },
	},
};

/** The columns of the far wall of a room of a home where a beam shows; the first home has one in its middle. */
export function postsOf(id: HomeRoomId | null): ReadonlyArray<number> {
	return id === null ? [10] : (PLANS[id].posts ?? []);
}

/** Every room this module furnishes. */
export const ROOM_IDS = Object.keys(PLANS) as ReadonlyArray<RoomId>;

/** The first and the last column of the counter of each building that has one, and what is on it. */
const COUNTERS = {
	bank: {
		cloth: "guild",
		from: 3,
		to: 16,
		goods: [
			["coins", 6],
			["scale", 11.8],
		],
	},
	workshop: {
		cloth: "shop",
		from: 7,
		to: 12,
		goods: [
			["shield-lying", 7.4],
			["ledger", 11],
		],
	},
	"house-1": {
		cloth: "shop",
		from: 7,
		to: 12,
		goods: [
			["stew", 7.3],
			["tray", 11.2],
		],
	},
	"house-5": {
		cloth: "guild",
		from: 7,
		to: 12,
		goods: [
			["tray", 7.2],
			["ledger", 11.2],
		],
	},
} as const;

/** The row the front of a counter ends on. */
const COUNTER_FOOT = 7;

/** Whether a room has one of those counters. */
function hasCounter(id: RoomId): id is keyof typeof COUNTERS {
	return id in COUNTERS;
}

/** The counter of a building, with bars over the bank's. */
function placeCounter(id: keyof typeof COUNTERS, sheet: TileSet): Furniture {
	let { cloth, from, goods, to } = COUNTERS[id];
	let tiles = Array.from({ length: to - from + 1 }, (_, index) =>
		placePiece(`counter-${cloth}`, from + index, COUNTER_FOOT - 2, sheet),
	).flat();
	for (let [name, column] of goods)
		tiles.push(...placePiece(name, column, COUNTER_FOOT - 2.12, sheet));
	for (let column: number = from; id === "bank" && column <= to; column++) {
		let isOpen = column === 9 || column === 10;
		tiles.push(...placePiece(isOpen ? "grille-open" : "grille", column, COUNTER_FOOT - 2.5, sheet));
	}
	return { foot: COUNTER_FOOT * TILE, tiles };
}

/** A furnished room. */
export interface FurnishedRoom {
	/** Its tiles as the rules read them, with solid ground under its furniture. */
	tiles: string[];
	interior: Interior;
	spots: Plan["spots"];
}

/** The sides each room opens to, on another one of its home. */
const OPENINGS: Readonly<Partial<Record<RoomId, ReadonlyArray<Side>>>> = {
	house: ["left"],
	"house-bedroom": ["right"],
	"large-house": ["left", "right"],
	"large-house-bedroom": ["right"],
	"large-house-store": ["left"],
	mansion: ["left", "right", "up"],
	"mansion-bedroom": ["right"],
	"mansion-store": ["left"],
	"mansion-study": ["down"],
};

/** Opens the wall of a room from its floor to one of its sides, two tiles wide. */
function open(rows: string[][], side: Side, [first, last]: Plan["columns"]): void {
	if (side === "left" || side === "right") {
		let [from, to] = side === "left" ? [0, first] : [last + 1, ROOM.columns];
		for (let row of [6, 7]) rows[row]!.fill(".", from, to);
		return;
	}
	let [from, to] = side === "up" ? [0, 5] : [BOTTOM + 1, ROOM.rows];
	for (let row = from; row < to; row++) rows[row]!.fill(".", 14, 16);
}

/** The tiles of a room: its floor, with `x` where something stands. */
function tilesOf(id: RoomId): string[] {
	let { columns, spots, standing, top } = PLANS[id];
	let [first, last] = columns;
	let rows: string[][] = Array.from({ length: ROOM.rows }, (_, row) =>
		Array.from({ length: ROOM.columns }, (_value, column) =>
			row >= top && row <= BOTTOM && column >= first && column <= last ? "." : "#",
		),
	);
	let fill = (from: number, foot: number, width: number, depth: number) => {
		for (let row = foot - depth; row < foot; row++) {
			for (let column = from; column < from + width; column++) {
				if (rows[row]?.[column] === ".") rows[row]![column] = "x";
			}
		}
	};
	for (let [, column, , foot, width, depth] of standing)
		fill(Math.round(column), foot, width, depth);
	if (spots.statue !== undefined) fill(9, top + 1, 2, 1);
	for (let side of OPENINGS[id] ?? []) open(rows, side, columns);
	if (hasCounter(id)) {
		let { from, to } = COUNTERS[id];
		fill(from, COUNTER_FOOT, to - from + 1, COUNTER_FOOT - top);
	}
	return rows.map((row) => row.join(""));
}

/** Whether a standing piece is the bookcase of the home, small or wide. */
function isBookcase([name]: Standing): boolean {
	return name === "shelf" || name === "bookcase";
}

/** The cases of a bookcase by their upper left corner in tiles, side by side, at each fullness. */
function placeBookcase(
	cases: ReadonlyArray<readonly [...piece: Flat, foot: number]>,
	sheet: TileSet,
): Furniture[] {
	return FULLNESS.map((fullness) => ({
		foot: Math.max(...cases.map(([, , , foot]) => foot)) * TILE,
		tiles: cases.flatMap(([name, column, row]) =>
			placePiece(`${name}-${fullness}`, column, row, sheet),
		),
	}));
}

/** The shelf of the first room at each fullness; the rest of that room is in its picture. */
export function firstShelf(sheet: TileSet): Furniture[] {
	return placeBookcase([["shelf", SHELF_CORNER.x / TILE, SHELF_CORNER.y / TILE, 6]], sheet);
}

/** Furnishes a room with the pieces of the sheet that `createFurniture` draws. */
export function furnishRoom(id: RoomId, sheet: TileSet): FurnishedRoom {
	let { flat, spots, standing } = PLANS[id];
	let placesOf = (kind: string) =>
		flat
			.filter(([name]) => name === kind)
			.map(([, column, row]) => ({ x: Math.round(column * TILE), y: Math.round(row * TILE) }));
	let hearth = standing.find(([name]) => name === "hearth");
	let cases = standing.filter(isBookcase);
	let pieces = standing
		.filter((piece) => !isBookcase(piece))
		.map(([name, column, row, foot]) => ({
			foot: foot * TILE,
			tiles: placePiece(name, column, row, sheet),
		}));
	if (hasCounter(id)) pieces.push(placeCounter(id, sheet));
	let candles = standing
		.filter(([name]) => name === "candles")
		.flatMap(([, column, row, foot]) =>
			[
				[3, 5],
				[7.5, 3.5],
				[12.5, 5],
			].map(([x, y]) => ({ x: column * TILE + x!, y: row * TILE + y!, foot: foot * TILE })),
		);
	return {
		tiles: tilesOf(id),
		spots,
		interior: {
			flat: flat
				.filter(([name]) => name !== "sunbeam")
				.flatMap(([name, column, row]) => placePiece(name, column, row, sheet)),
			standing: pieces,
			...(cases.length === 0
				? {}
				: {
						bookcase: placeBookcase(
							cases.map(([name, column, row, foot]) => [name, column, row, foot] as const),
							sheet,
						),
					}),
			windows: placesOf("window"),
			lanterns: placesOf("lantern-out"),
			fire:
				hearth === undefined ? null : { x: (hearth[1] + 1.5) * TILE, y: (hearth[2] + 2.2) * TILE },
			candles,
			sunbeams: flat
				.filter(([name]) => name === "sunbeam")
				.flatMap(([name, column, row]) => placePiece(name, column, row, sheet)),
			glass: placesOf("glass").map(({ x, y }) => ({ x: x + 4, y: y + 4, width: 8, height: 21.5 })),
		},
	};
}

/** What the statue is made of at each stage, from its light to its dark, and its ornaments. */
const STONES = {
	cottage: ["#fff4dc", "#ecd8b0", "#c8ac84", "#987c60", "#6c5648"],
	house: ["#ffe0b0", "#e0a868", "#b07844", "#80503a", "#523430"],
	"large-house": ["#ffffff", "#e8f0fc", "#bccce8", "#8098c4", "#506494"],
	mansion: ["#fffbd0", "#ffe07c", "#e4ac3c", "#ac7428", "#74481f"],
} as const;

/** The statue of a god at home: sandstone, bronze, silver and at last gold. */
export function statueAt(stage: "room" | keyof typeof STONES, god: GodId | null): Drawing {
	let statue = god === null ? UNCARVED : GOD_STATUES[god];
	if (stage === "room") return statue;
	let [c, b, a, A, D] = STONES[stage];
	let palette: Palette = { ...statue.palette, c, b, a, A, D };
	if (stage === "mansion") Object.assign(palette, { z: "#ffffff", y: "#a8ecff", Y: "#4c94d0" });
	return { ...statue, palette };
}
