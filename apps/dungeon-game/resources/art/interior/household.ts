/**
 * What makes each room of a home the one it is: a wardrobe and a night table for whoever sleeps there,
 * and a desk, a globe and a map for whoever studies. They share the wood of the rest of the furniture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, join } from "../tileset";

import { DESK } from "./household/desk";
import { GLOBE } from "./household/globe";
import { COAST_MAP } from "./household/map";
import { NIGHT_TABLE } from "./household/night-table";
import { WARDROBE } from "./household/wardrobe";

/** What the rooms of a home are furnished with besides what every building has. */
export const HOUSEHOLD_TILES: Tiles = join(
	cut("wardrobe", WARDROBE),
	cut("night-table", NIGHT_TABLE),
	cut("desk", DESK),
	cut("globe", GLOBE),
	cut("map", COAST_MAP),
);
