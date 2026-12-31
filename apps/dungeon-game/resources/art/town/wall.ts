/**
 * The stone wall around the town as 32 by 32 tiles, seen from the south and from above as the houses
 * are: the tall outer face of its lower side, the way along its top between two battlements, round
 * towers with pointed roofs, and the house over the closed gate.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, join } from "../tileset";

import { BOTTOM_WALL } from "./wall/bottom";
import { GATEHOUSE } from "./wall/gatehouse";
import { CLIMBERS, HANGING_IVY } from "./wall/ivy";
import { WALL_SHADES } from "./wall/shade";
import { SIDE } from "./wall/side";
import { TORCH, TORCH_FLAME } from "./wall/torch";
import { TOWER_PIECE } from "./wall/tower";

/** The tiles of the wall. */
export const WALL_TILES: Tiles = join(
	cut("wall-side", SIDE),
	cut("wall-bottom", BOTTOM_WALL),
	cut("tower", TOWER_PIECE),
	cut("gatehouse", GATEHOUSE),
	cutFrames("wall-ivy", HANGING_IVY),
	cutFrames("wall-climber", CLIMBERS),
	{
		"wall-torch": TORCH,
		"lit-wall-torch": TORCH_FLAME,
		"wall-shade": WALL_SHADES.frame("shade"),
		"wall-shade-e": WALL_SHADES.frame("shade-e"),
		"wall-behind": WALL_SHADES.frame("behind"),
		"passage-shade": WALL_SHADES.frame("passage"),
	},
);

export { WALL_VARIANTS } from "./wall/ivy";
