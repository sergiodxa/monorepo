/**
 * The train of the mine that left its rails: the engine on its last few sleepers, a wagon over the ore it spilled and
 * another one with its wheels up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Scenery } from "./scenery";

import { drawEngine } from "./train/engine";
import { drawRails } from "./train/rails";
import { drawTurned } from "./train/turned";
import { drawWagon } from "./train/wagon";

/** The train, off its rails. */
export const TRAIN: Scenery = {
	flat: [{ name: "rails", column: 0, row: 5, columns: 11, rows: 5, draw: drawRails }],
	stands: [
		{ name: "wagon", column: 13, row: 2, columns: 4, rows: 3, draw: drawWagon },
		{ name: "turned", column: 1, row: 8, columns: 4, rows: 3, draw: drawTurned },
		{ name: "engine", column: 11, row: 7, columns: 8, rows: 4, draw: drawEngine },
	],
	lamps: [],
};
