/**
 * What only the ranch of the town has: the bales of hay, the water, and the gate its fence opens at, with a board
 * that shows the print of a paw. The grass, the rock and the fence are those of the rest of the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GATE } from "~/app/services/game/ranch-map";

import type { Tiles } from "../tileset";

import { cut, join } from "../tileset";

import type { Stand } from "./build";

import { Stack } from "./build";
import { BALE } from "./ranch/bale";
import { RANCH_GATE } from "./ranch/gate";
import { SIZE } from "./ranch/gate";
import { TROUGH } from "./ranch/trough";

/** The tiles only the ranch uses. */
export const RANCH_TILES: Tiles = join(
	cut("hay", BALE),
	cut("trough", TROUGH),
	cut("ranch-gate", RANCH_GATE),
);

/** Puts the gate over the way in, with its board in the middle of the beam. */
export function layRanchGate(): Stand {
	let { column, columns, row } = GATE;
	return new Stack(row)
		.piece("ranch-gate", column - 1, row - SIZE.rows + 1, SIZE.columns, SIZE.rows)
		.put("sign-ranch", column + (columns - 1) / 2, row - 1.45)
		.stand();
}
