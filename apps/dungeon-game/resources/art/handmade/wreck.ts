/**
 * The ship that ended up far under the sea it sailed: its bow against the wall, open where it hit, and its mast
 * across the room with what is left of the sail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawBow } from "./wreck/bow";
import { drawMast } from "./wreck/mast";
import { drawPlanks } from "./wreck/planks";

/** The ship, broken. */
export const WRECK: Scenery = {
	flat: [{ name: "planks", column: 6, row: 5, columns: 8, rows: 4, draw: drawPlanks }],
	stands: [
		{ name: "bow", column: 12, row: 1, columns: 7, rows: 5, draw: drawBow },
		{ name: "mast", column: 1, row: 8, columns: 7, rows: 3, draw: drawMast },
	],
	lamps: [],
};
