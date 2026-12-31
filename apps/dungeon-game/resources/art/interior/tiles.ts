/**
 * The furniture of the Guild, the smith and the shop as 32 by 32 tiles: counters that go from wall to
 * wall, cases, the forge, and what hangs from the walls. Every piece uses the colors of the town, and
 * the pieces of the church join them on one sheet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, join, named } from "../tileset";
import { PROP_TILES } from "../town/props";

import { BOARD_TILES } from "./board";
import { CHURCH_TILES } from "./church";
import { ANVIL } from "./tiles/anvil";
import { HALL_BANNER } from "./tiles/banner";
import { BLADES } from "./tiles/blades";
import { BOOKCASES, BOTTLE_CASES, PAPER_CASE } from "./tiles/cases";
import { COUNTERS, COUNTER_ENDS, COUNTER_JOINTS, COUNTER_RETURNS } from "./tiles/counter";
import { CREST } from "./tiles/crest";
import { FULL } from "./tiles/full";
import { HEARTH } from "./tiles/hearth";
import { HERBS } from "./tiles/herbs";
import { LANTERNS } from "./tiles/lantern";
import { LEDGER } from "./tiles/ledger";
import { MATS } from "./tiles/mat";
import { RUNNERS } from "./tiles/runner";
import { SACK } from "./tiles/sack";
import { SCALE } from "./tiles/scale";
import { WALL_SHIELDS } from "./tiles/shield";
import { RETURN_STONE } from "./tiles/stone";
import { TABLE } from "./tiles/table";
import { TRAY } from "./tiles/tray";
import { ROOM_WINDOW } from "./tiles/window";

/** Every piece of furniture. */
export const INTERIOR_TILES: Tiles = join(
	PROP_TILES,
	CHURCH_TILES,
	cut("crate-full", FULL.frame("crate")),
	cut("barrel-full", FULL.frame("barrel")),
	BOARD_TILES,
	cutFrames("counter", COUNTERS),
	named("end", COUNTER_ENDS),
	named("return", COUNTER_RETURNS),
	named("joint", COUNTER_JOINTS),
	cut("window", ROOM_WINDOW),
	cut("banner", HALL_BANNER),
	cut("crest", CREST),
	cut("papers", PAPER_CASE),
	cutFrames("bookcase", BOOKCASES),
	cut("bottles", BOTTLE_CASES.frame("bottles")),
	cut("flasks", BOTTLE_CASES.frame("flasks")),
	{ scale: SCALE, ledger: LEDGER, tray: TRAY, stone: RETURN_STONE },
	cut("table", TABLE),
	cut("hearth", HEARTH),
	cut("anvil", ANVIL),
	cut("blades", BLADES),
	named("shield", WALL_SHIELDS),
	{ herbs: HERBS },
	cut("sack", SACK),
	cutFrames("runner", RUNNERS),
	cutFrames("mat", MATS),
	named("lantern", LANTERNS),
);

export type { Trade } from "./tiles/trades";
