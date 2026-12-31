/**
 * What stands in the streets of the town as 32 by 32 tiles: trees, the well, lamps, benches, stalls and
 * signs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, join } from "../tileset";

import { APPLE_TREE } from "./props/apple-tree";
import { BARREL } from "./props/barrel";
import { BENCH } from "./props/bench";
import { BUSH } from "./props/bush";
import { CLOTHESLINE } from "./props/clothesline";
import { CRATE } from "./props/crate";
import { LAMP } from "./props/lamp";
import { NOTICE_BOARD } from "./props/notice-board";
import { OAKS } from "./props/oak";
import { PINE } from "./props/pine";
import { SIGNPOST } from "./props/signpost";
import { STALL } from "./props/stall";
import { WELL } from "./props/well";

/** The tiles of what stands in the streets. */
export const PROP_TILES: Tiles = join(
	cutFrames("oak", OAKS),
	cut("pine", PINE),
	cut("apple-tree", APPLE_TREE),
	cut("clothesline", CLOTHESLINE),
	{ bush: BUSH },
	cut("well", WELL),
	cut("lamp", LAMP),
	cut("bench", BENCH),
	cut("crate", CRATE),
	cut("barrel", BARREL),
	cut("stall", STALL),
	cut("sign", SIGNPOST),
	cut("notice-board", NOTICE_BOARD),
);
