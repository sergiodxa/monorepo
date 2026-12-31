/**
 * The crucible of the forge: a pot taller than anybody that still has melted metal in it, hung from the dark by its
 * chains, and the ingots that were poured from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawIngots } from "./crucible/ingots";
import { drawPot } from "./crucible/pot";
import { drawSpill } from "./crucible/spill";

/** The crucible, with the light of the metal in it. */
export const CRUCIBLE: Scenery = {
	flat: [{ name: "spill", column: 4, row: 5, columns: 9, rows: 5, draw: drawSpill }],
	stands: [
		{ name: "pot", column: 3, row: 1, columns: 5, rows: 5, draw: drawPot },
		{ name: "ingots", column: 13, row: 8, columns: 6, rows: 3, draw: drawIngots },
	],
	lamps: [
		{ kind: "forge", x: 88, y: 56, turn: null },
		{ kind: "torch", x: 88, y: 88, turn: null },
		{ kind: "window", x: 284, y: 156, turn: null },
	],
};
