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

import type { Tiles } from "../tileset";

import { join } from "../tileset";

import type { Stand } from "./build";

import { Stack } from "./build";
import { KEEPSAKE_THINGS, NAMES } from "./keepsakes/things";

/** The tiles of the sets, one for each thing. */
export const KEEPSAKE_TILES: Tiles = join(KEEPSAKE_THINGS);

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
