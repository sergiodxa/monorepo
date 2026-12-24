/**
 * Where the furniture of each building goes: what lies on the floor or hangs from a wall, and what
 * stands, by the row of its foot, so the keeper stands behind the counter and the character before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TILE } from "~/app/services/game/floor";

import type { Placement } from "../layout";
import type { TileSet } from "../tiles";

import type { Trade } from "./tiles";

import { INTERIOR_TILES } from "./tiles";

/** A piece by its name and its upper left corner, in tiles; pieces on a wall can sit between two. */
type Piece = readonly [name: string, column: number, row: number];

/** A piece that stands on the floor. */
export interface Furniture {
	/** Where it stands, in units, which decides who covers whom. */
	foot: number;
	tiles: Placement[];
}

/** The furniture of a room. */
export interface Interior {
	/** What everyone walks or stands in front of. */
	flat: Placement[];
	standing: Furniture[];
	/** Where the windows and the lanterns are, by their upper left corner, in units. */
	windows: ReadonlyArray<{ x: number; y: number }>;
	lanterns: ReadonlyArray<{ x: number; y: number }>;
	/** The mouth of the forge, when there is one. */
	fire: { x: number; y: number } | null;
	/** The flames of its candles, by their foot, with the row of what holds them. */
	candles: ReadonlyArray<{ x: number; y: number; foot: number }>;
	/** The colors that its glass leaves on the floor by day. */
	sunbeams: Placement[];
	/** The colored glass, in units, which darkens with the sky outside. */
	glass: ReadonlyArray<{ x: number; y: number; width: number; height: number }>;
}

/** What goes in a room. The foot of a standing piece is the row its lower side ends on. */
interface Plan {
	flat: ReadonlyArray<Piece>;
	standing: ReadonlyArray<readonly [...piece: Piece, foot: number]>;
	/** The first and the last column of the counter, and which of its ends go back to the wall. */
	counter: readonly [from: number, to: number, returns: string];
	/** What is on the counter. */
	goods: ReadonlyArray<readonly [name: string, column: number]>;
}

/** The row the front of every counter ends on. */
const COUNTER_FOOT = 7;

/** The furniture of each trade. */
const PLANS: Readonly<Record<Trade, Plan>> = {
	guild: {
		flat: [
			["window", 5, 2.1],
			["window", 13, 2.1],
			["banner", 7, 2],
			["banner", 12, 2],
			["crest", 9, 1.9],
			["lantern-out", 4.2, 2.1],
			["lantern-out", 14.8, 2.1],
			["runner-n", 9, 7],
			["runner-m", 9, 8],
			["runner-s", 9, 9],
		],
		standing: [
			["notice-board", 3, 3, 5],
			["papers", 15, 2, 5],
			["table", 3, 7, 10],
			["table", 15, 7, 10],
		],
		counter: [6, 13, "we"],
		goods: [
			["ledger", 7],
			["scale", 11.6],
		],
	},
	smith: {
		flat: [
			["window", 8, 2.1],
			["blades", 4, 2],
			["shield-wood", 6, 2.1],
			["shield-blue", 7, 2.1],
			["lantern-out", 10, 2.1],
			["mat-red", 5.5, 7],
		],
		standing: [
			["hearth", 11, 2, 5],
			["barrel-full", 14.9, 4, 6],
			["anvil", 11, 6, 8],
			["crate-full", 15, 7, 9],
			["barrel", 15, 8, 10],
			["crate", 4, 8, 10],
		],
		counter: [4, 9, "e"],
		goods: [["shield-lying", 4.7]],
	},
	shop: {
		flat: [
			["window", 9, 2.1],
			["herbs", 8, 2.1],
			["herbs", 11, 2.1],
			["mat-green", 8.5, 7],
		],
		standing: [
			["bottles", 5, 2, 5],
			["flasks", 12, 2, 5],
			["sack", 5, 7, 9],
			["crate", 5, 8, 10],
			["barrel", 14, 7, 9],
			["sack", 14, 8, 10],
		],
		counter: [5, 14, ""],
		goods: [
			["tray", 6.2],
			["stone", 12.6],
		],
	},
};

/** The tiles of a piece of a sheet: the ones cut from it, or the only one it has. */
export function placePiece(
	name: string,
	column: number,
	row: number,
	sheet: TileSet = INTERIOR_TILES,
): Placement[] {
	let at = (x: number, y: number) => ({
		x: Math.round((column + x) * TILE),
		y: Math.round((row + y) * TILE),
	});
	if (sheet[name] !== undefined) return [{ tile: name, ...at(0, 0) }];
	return Object.keys(sheet).flatMap((tile) => {
		let [x, y] = tile.startsWith(`${name}-`) ? tile.slice(name.length + 1).split("-") : [];
		if (x === undefined || y === undefined || Number.isNaN(Number(x) + Number(y))) return [];
		return [{ tile, ...at(Number(x), Number(y)) }];
	});
}

/** The counter with what is on it. */
function placeCounter(trade: Trade): Furniture {
	let { counter, goods } = PLANS[trade];
	let [from, to, returns] = counter;
	let tiles: Placement[] = [];
	for (let row of [4, 5]) {
		if (returns.includes("w")) tiles.push(...placePiece("return-w", from, row));
		if (returns.includes("e")) tiles.push(...placePiece("return-e", to, row));
	}
	for (let column = from; column <= to; column++)
		tiles.push(...placePiece(`counter-${trade}`, column, COUNTER_FOOT - 2));
	for (let [side, column] of [
		["w", from],
		["e", to],
	] as const) {
		if (!returns.includes(side)) continue;
		tiles.push(...placePiece(`joint-${side}`, column, COUNTER_FOOT - 2));
		tiles.push(...placePiece(`end-${side}`, column, COUNTER_FOOT - 1.6));
		tiles.push(...placePiece(`end-${side}`, column, COUNTER_FOOT - 1));
	}
	for (let [name, column] of goods)
		tiles.push(...placePiece(name, column, COUNTER_FOOT - 2 - 0.12));
	return { foot: COUNTER_FOOT * TILE, tiles };
}

/** Lays out the furniture of a trade. */
export function layInterior(trade: Trade): Interior {
	let { flat, standing } = PLANS[trade];
	let placesOf = (kind: string) =>
		flat
			.filter(([name]) => name === kind)
			.map(([, column, row]) => ({ x: Math.round(column * TILE), y: Math.round(row * TILE) }));
	let hearth = standing.find(([name]) => name === "hearth");
	return {
		flat: flat.flatMap((piece) => placePiece(...piece)),
		standing: [
			...standing.map(([name, column, row, foot]) => ({
				foot: foot * TILE,
				tiles: placePiece(name, column, row),
			})),
			placeCounter(trade),
		],
		windows: placesOf("window"),
		lanterns: placesOf("lantern-out"),
		fire:
			hearth === undefined ? null : { x: (hearth[1] + 1.5) * TILE, y: (hearth[2] + 2.2) * TILE },
		candles: [],
		sunbeams: [],
		glass: [],
	};
}

/** The first column under each altar of the church, and the columns of its windows, stands and pews. */
const CHURCH = {
	altars: [3, 9, 15],
	windows: [1.5, 5.5, 13.5, 17.5],
	stands: [7, 12],
	pews: [3, 12],
};

/** The rows a pew stands on. */
const PEW_ROWS = [7, 9] as const;

/** The parts of a window's glass and of the rose's, from their upper left corner, in units. */
const PANES = {
	window: [
		[5.5, 4, 5, 2],
		[4, 6, 8, 19.5],
	],
	rose: [
		[13.5, 0.5, 9, 1.5],
		[9.5, 2, 17, 4],
		[6, 6, 24, 13],
		[9.5, 19, 17, 4],
		[13.5, 23, 9, 1.5],
	],
} as const;

/** Places the parts of some glass by its upper left corner, in units. */
function placeGlass(kind: keyof typeof PANES, left: number, top: number): Interior["glass"] {
	return PANES[kind].map(([x, y, width, height]) => ({ x: left + x, y: top + y, width, height }));
}

/** Lays out the church: its altars against the far wall, the aisle, and the pews on both sides. */
export function layChurch(): Interior {
	let { altars, pews, stands, windows } = CHURCH;
	return {
		flat: [
			...windows.flatMap((column) => placePiece("glass", column, 2)),
			...altars
				.filter((column) => column !== 9)
				.flatMap((column) => placePiece("niche", column, 2)),
			...placePiece("bay", 8, 0.5),
			...altars.flatMap((column) => placePiece("dais", column, 4.25)),
			...placePiece("aisle-n", 9, 6),
			...placePiece("aisle-m", 9, 7),
			...placePiece("aisle-m", 9, 8),
			...placePiece("aisle-s", 9, 9),
		],
		standing: [
			...altars.map((column) => ({
				foot: 5 * TILE + 1,
				tiles: [
					...placePiece("offering-w", column, 4.2),
					...placePiece("offering-e", column + 1, 4.2),
				],
			})),
			...stands.map((column) => ({ foot: 5 * TILE, tiles: placePiece("candles", column, 3) })),
			...pews.flatMap((column) =>
				PEW_ROWS.map((row) => ({
					foot: (row + 1) * TILE,
					tiles: placePiece("pew", column, row - 1),
				})),
			),
		],
		windows: [],
		lanterns: [],
		fire: null,
		candles: [
			...altars.flatMap((column) =>
				[column * TILE + 3.25, column * TILE + 28.75].map((x) => ({
					x,
					y: Math.round(4.2 * TILE) + 8.5,
					foot: 5 * TILE + 1,
				})),
			),
			...stands.flatMap((column) =>
				[
					[3, 5],
					[7.5, 3.5],
					[12.5, 5],
				].map(([x, y]) => ({ x: column * TILE + x!, y: 3 * TILE + y!, foot: 5 * TILE })),
			),
		],
		sunbeams: windows.flatMap((column) => placePiece("sunbeam", column, 4.6)),
		glass: [
			...windows.flatMap((column) => placeGlass("window", column * TILE, 2 * TILE)),
			...placeGlass("rose", 8 * TILE + 13.75, 0.5 * TILE + 7),
		],
	};
}
