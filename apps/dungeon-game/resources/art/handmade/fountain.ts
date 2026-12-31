/**
 * The fountain that froze while it ran: its water stands in the air between one bowl and the next, and the jars
 * left beside it are held by the ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawFountain } from "./fountain/bowls";
import { drawJars } from "./fountain/jars";

/** The fountain, frozen. */
export const FOUNTAIN: Scenery = {
	flat: [],
	stands: [
		{ name: "fountain", column: 12, row: 1, columns: 5, rows: 5, draw: drawFountain },
		{ name: "jars", column: 1, row: 8, columns: 4, rows: 3, draw: drawJars },
	],
	lamps: [],
};
