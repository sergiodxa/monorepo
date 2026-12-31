/**
 * The tiles of the town that the dungeon also uses, for its safe zones and its cities. It reads only the drawings
 * these come from, so painting a floor starts without drawing the cliff, the wall and the gardens of the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { BOARD_TILES } from "../interior/board";
import { cut, cutFrames, join, named } from "../tileset";

import { BUILDING_TILES } from "./buildings";
import { COBBLES } from "./ground/cobbles";
import { INN_TILES } from "./inn";
import { KEEPSAKE_TILES } from "./keepsakes";
import { litTiles } from "./lights";
import { BARREL } from "./props/barrel";
import { BENCH } from "./props/bench";
import { CRATE } from "./props/crate";
import { LAMP } from "./props/lamp";
import { NOTICE_BOARD } from "./props/notice-board";
import { SIGNPOST } from "./props/signpost";
import { STALL } from "./props/stall";
import { BRAZIER, BRAZIER_FLAMES } from "./rock/brazier";
import { COLUMNS } from "./rock/column";
import { SERVICE_TILES } from "./services";
import { TORCH, TORCH_FLAME } from "./wall/torch";

/** The tiles without their lit glass, in the order of the sheet of the town. */
const UNLIT: Tiles = join(
	named("cobbles", COBBLES),
	BUILDING_TILES,
	cut("lamp", LAMP),
	cut("bench", BENCH),
	cut("crate", CRATE),
	cut("barrel", BARREL),
	cut("stall", STALL),
	cut("sign", SIGNPOST),
	cut("notice-board", NOTICE_BOARD),
	BOARD_TILES,
	cutFrames("column", COLUMNS),
	cut("brazier", BRAZIER),
	named("flame", BRAZIER_FLAMES),
	{ "wall-torch": TORCH, "lit-wall-torch": TORCH_FLAME },
	SERVICE_TILES,
	INN_TILES,
	KEEPSAKE_TILES,
);

/** The tiles, with the ones that show windows and lamps lit. */
export const TOWN_TILES_BELOW: Tiles = join(UNLIT, litTiles(UNLIT));
