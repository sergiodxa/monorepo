/**
 * The tree a storm brought down long ago: its stump, still splintered, and its hollow trunk on the floor with moss
 * and small mushrooms on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawLitter } from "./trunk/litter";
import { drawStump } from "./trunk/stump";
import { drawTrunk } from "./trunk/trunk";

/** The tree, fallen. */
export const TRUNK: Scenery = {
	flat: [{ name: "litter", column: 4, row: 5, columns: 9, rows: 5, draw: drawLitter }],
	stands: [
		{ name: "stump", column: 3, row: 2, columns: 5, rows: 4, draw: drawStump },
		{ name: "trunk", column: 11, row: 7, columns: 8, rows: 4, draw: drawTrunk },
	],
	lamps: [],
};
