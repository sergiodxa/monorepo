/**
 * The fallen colossus: a giant of stone on its back, broken in two at the waist, with a crown, a beard and
 * the hilt of its sword still in its hands. Nobody remembers who it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawChest } from "./colossus/chest";
import { drawDust } from "./colossus/dust";
import { drawLegs } from "./colossus/legs";

/** The colossus, broken in two. */
export const COLOSSUS: Scenery = {
	flat: [{ name: "dust", column: 8, row: 4, columns: 4, rows: 6, draw: drawDust }],
	stands: [
		{ name: "chest", column: 3, row: 4, columns: 6, rows: 4, draw: drawChest },
		{ name: "legs", column: 11, row: 4, columns: 6, rows: 4, draw: drawLegs },
	],
	lamps: [],
};
