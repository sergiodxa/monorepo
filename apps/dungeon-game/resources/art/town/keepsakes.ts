/**
 * The sets of things the neighbors collect, in sight once they are whole: bells under the eaves of a house,
 * plates on the front of another, and a lamp on each apple tree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeepsakeId } from "~/app/services/game/neighborhood/state";
import type { Prop } from "~/app/services/game/types";

import { KEEPSAKES } from "~/app/services/game/neighborhood/balance";
import { BUILDINGS } from "~/app/services/game/town";

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { Sketch, TILE } from "../sketch";

import type { Stand } from "./build";

import { Stack } from "./build";

/** The light, the body and the shade of each thing of a set, from the first one found to the last. */
const HUES: Readonly<Record<KeepsakeId, ReadonlyArray<readonly [string, string, string]>>> = {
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
const NAMES: Readonly<Record<KeepsakeId, string>> = {
	bells: "bell",
	plates: "plate",
	lamps: "lamp-tree",
};

/** The grid of one thing of a set, by its place in the set. */
export function keepsakeGrid(set: KeepsakeId, index: number): Grid {
	let [light = "", body = "", shade = ""] = HUES[set][index] ?? [];
	let hues: Record<string, string> = { 1: light, 2: body, 3: shade };
	return SHAPES[set].map((row) => row.replace(/[123]/g, (key) => hues[key]!));
}

/** One thing of a set on a tile. */
function drawOne(set: KeepsakeId, index: number): string[] {
	let grid = keepsakeGrid(set, index);
	return new Sketch().stamp(grid, Math.round((TILE - grid[0]!.length) / 2), 2).tile();
}

/** The tiles of the sets, one for each thing. */
export const KEEPSAKE_TILES: TileSet = Object.fromEntries(
	(Object.keys(HUES) as KeepsakeId[]).flatMap((set) =>
		HUES[set].map((_, index) => [`${NAMES[set]}-${index}`, drawOne(set, index)] as const),
	),
);

/** Where each house shows its set, from its corner and its foot. */
const HOUSES = {
	plates: {
		house: "house-1",
		places: [
			[1.5, -2.55],
			[2.5, -2.55],
			[0.55, -1.95],
			[3.45, -1.95],
		],
	},
	bells: {
		house: "house-5",
		places: [
			[0.4, -1.3],
			[1.5, -1.3],
			[3.5, -1.3],
			[4.6, -1.3],
		],
	},
} as const;

/** Lays the sets in sight. */
export function layKeepsakes(
	whole: ReadonlyArray<KeepsakeId>,
	props: ReadonlyArray<Prop>,
): Stand[] {
	return whole.flatMap((set) => {
		if (set === "lamps") {
			let trees = props.filter(({ kind }) => kind === "apple-tree").slice(0, KEEPSAKES.count);
			return trees.map(({ column, row }, index) =>
				new Stack(row).put(`lamp-tree-${index}`, column - 0.1, row - 1.1).stand(),
			);
		}
		let { house, places } = HOUSES[set];
		let { column, row, rows } = BUILDINGS.find(({ id }) => id === house)!;
		let foot = row + rows - 1;
		let stack = new Stack(foot);
		for (let [index, [x, y]] of places.entries()) {
			stack.put(`${NAMES[set]}-${index}`, column + x, foot + y);
		}
		return [stack.stand()];
	});
}
