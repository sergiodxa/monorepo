/**
 * The great bell that came down with its tower: it stands crooked in the floor it broke, with a crack from its lip,
 * and across the room are the beam it hung from and the stones that came with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawBeam } from "./bell/beam";
import { drawBell } from "./bell/bell";
import { drawCracks } from "./bell/cracks";

/** The bell, where it fell. */
export const BELL: Scenery = {
	flat: [{ name: "cracks", column: 6, row: 5, columns: 9, rows: 5, draw: drawCracks }],
	stands: [
		{ name: "beam", column: 1, row: 2, columns: 4, rows: 3, draw: drawBeam },
		{ name: "bell", column: 12, row: 7, columns: 5, rows: 4, draw: drawBell },
	],
	lamps: [],
};
