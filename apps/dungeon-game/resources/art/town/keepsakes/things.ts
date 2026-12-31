/**
 * The things of the sets that hang in the town, drawn once for each kind and written with the hues of each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeepsakeId } from "~/app/services/game/neighborhood/state";

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** The light, the body and the shade of each thing of a set, from the first one found to the last. */
export const HUES: Readonly<Record<KeepsakeId, ReadonlyArray<readonly [string, string, string]>>> =
	{
		bells: [
			["u", "v", "w"],
			["U", "V", "X"],
			["1", "2", "4"],
			["α", "β", "δ"],
		],
		plates: [
			["α", "γ", "δ"],
			["1", "2", "3"],
			["ζ", "η", "ι"],
			["u", "v", "w"],
		],
		lamps: [
			["u", "v", "w"],
			["1", "2", "3"],
			["α", "β", "δ"],
			["ζ", "η", "ι"],
		],
	};

/** The shape of each kind, whose `1`, `2` and `3` take the hues of each one. */
const SHAPES: Readonly<Record<KeepsakeId, Grid>> = {
	bells: [
		".......00.......",
		".......0F.......",
		".......0F.......",
		"......0000......",
		".....012230.....",
		"....01222230....",
		"....01222230....",
		"....01222230....",
		"...0122222330...",
		"...0122222330...",
		"..012222223330..",
		"..000000000000..",
		"......0vw0......",
		".......00.......",
	],
	plates: [
		".....00000000.....",
		"...001111111200...",
		"..01122222222230..",
		".0112RRRRRRRR2230.",
		".012RRRRRRRRRR230.",
		"012RRRR1221RRRR230",
		"012RRR122221RRR230",
		"012RRR222222RRR230",
		"012RRR222222RRV230",
		"012RRRR2222RRRV230",
		"012RRRRR33RRRRV230",
		".012RRRR33RRRV230.",
		".0122RRRRRRVV2230.",
		"..01222222222330..",
		"...003333333300...",
		".....00000000.....",
	],
	lamps: [
		".......00.......",
		".......0........",
		".....000000.....",
		"....01222230....",
		"...0122222230...",
		"...0000000000...",
		"...0NNOOOOPP0...",
		"...0NOOOOOOP0...",
		"...0NOOOOOOP0...",
		"...0NOOOOOOP0...",
		"...0NNOOOOPP0...",
		"...0000000000...",
		"....01222230....",
		".....000000.....",
	],
};

/** What each kind is called among the tiles; a lamp is named so that it lights up at dusk. */
export const NAMES: Readonly<Record<KeepsakeId, string>> = {
	bells: "bell",
	plates: "plate",
	lamps: "lamp-tree",
};

/** The rows of one thing of a set, by its place in the set. */
function rowsOf(set: KeepsakeId, index: number): Grid {
	let [light = "", body = "", shade = ""] = HUES[set][index] ?? [];
	let hues: Record<string, string> = { 1: light, 2: body, 3: shade };
	return SHAPES[set].map((row) => row.replace(/[123]/g, (key) => hues[key]!));
}

/** One thing of a set on a tile. */
function drawOne(set: KeepsakeId, index: number): string[] {
	let grid = rowsOf(set, index);
	return new Sketch().stamp(grid, Math.round((TILE - grid[0]!.length) / 2), 2).tile();
}

/** The things of a set by their place in it, each at its own size. */
function drawSet(set: KeepsakeId): Family {
	return familyOf(
		Object.fromEntries(HUES[set].map((_, index) => [index, rowsOf(set, index)] as const)),
		TOWN_PALETTE,
	);
}

/** The things of every set as they are in the hand of whoever finds one. */
export const KEEPSAKE_SETS: Readonly<Record<KeepsakeId, Family>> = {
	bells: drawSet("bells"),
	plates: drawSet("plates"),
	lamps: drawSet("lamps"),
};

/** Every thing on a tile, by the name of its kind and its place in the set. */
export const KEEPSAKE_THINGS: Family = familyOf(
	Object.fromEntries(
		(Object.keys(HUES) as KeepsakeId[]).flatMap((set) =>
			HUES[set].map((_, index) => [`${NAMES[set]}-${index}`, drawOne(set, index)] as const),
		),
	),
	TOWN_PALETTE,
);
