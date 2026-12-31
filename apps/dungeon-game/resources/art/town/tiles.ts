/**
 * The whole tilesheet of the town: its ground, the pieces of its buildings and what stands in its
 * streets. Every place of the town is put together from these tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family, Tiles } from "../tileset";

import { BOARD_TILES } from "../interior/board";
import { VEINS } from "../tiles/veins";
import { familyOf, join } from "../tileset";

import { BUILDING_TILES } from "./buildings";
import { FEAST_TILES } from "./feast";
import { GARDEN_TILES } from "./gardens";
import { GROUND_TILES } from "./ground";
import { INN_TILES } from "./inn";
import { KEEPSAKE_TILES } from "./keepsakes";
import { litTiles } from "./lights";
import { TOWN_PALETTE } from "./palette";
import { PLACE_TILES } from "./places";
import { PROP_TILES } from "./props";
import { RANCH_TILES } from "./ranch";
import { ROCK_TILES } from "./rock";
import { SERVICE_TILES } from "./services";
import { WALL_TILES } from "./wall";

/** The keys of crystal in the palette of the town, by the ones it has in the dungeon. */
const CRYSTAL: Readonly<Record<string, string>> = { 1: "g", 2: "!", 3: "?" };

/** The crystals of the dungeon, which also grow on the rock over its entrance. */
const CRYSTALS: Family = familyOf(
	Object.fromEntries(
		Object.entries(VEINS).map(([name, grid]) => [
			name,
			grid.map((row) => row.replace(/[123]/g, (key) => CRYSTAL[key]!)),
		]),
	),
	TOWN_PALETTE,
);

/** The tiles of the town, by name, without their lit glass. */
const UNLIT: Tiles = join(
	GROUND_TILES,
	BUILDING_TILES,
	PROP_TILES,
	BOARD_TILES,
	ROCK_TILES,
	WALL_TILES,
	GARDEN_TILES,
	CRYSTALS,
	SERVICE_TILES,
	INN_TILES,
	FEAST_TILES,
	KEEPSAKE_TILES,
	PLACE_TILES,
	RANCH_TILES,
);

/** The tiles of the town, by name, with the ones that show its windows and lamps lit. */
export const TOWN_TILES: Tiles = join(UNLIT, litTiles(UNLIT));
