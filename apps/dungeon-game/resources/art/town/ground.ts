/**
 * The ground of the town as 32 by 32 tiles: grass, dirt, cobbles and water, the edges where one meets
 * another, and the fences.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { join, named } from "../tileset";

import { COBBLES } from "./ground/cobbles";
import { DIRT } from "./ground/dirt";
import { EDGES } from "./ground/edges";
import { FENCES } from "./ground/fence";
import { FLOWERS } from "./ground/flowers";
import { GRASS } from "./ground/grass";
import { GLINTS, WATER } from "./ground/water";

/** The tiles of the ground. */
export const GROUND_TILES: Tiles = join(
	named("grass", GRASS),
	named("dirt", DIRT),
	named("cobbles", COBBLES),
	{ water: WATER },
	named("glint", GLINTS),
	named("flowers", FLOWERS),
	EDGES,
	FENCES,
);

export { CORNERS } from "./ground/sides";
export type { TileSide } from "./ground/sides";
export { TOWN_VARIANTS } from "./ground/variants";
