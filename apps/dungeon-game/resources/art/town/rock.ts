/**
 * The mountain along the top of the town as 32 by 32 tiles, and the old entrance to the dungeon in it:
 * cliffs with grassy ledges, the carved arch, and the terrace with its columns, statues and braziers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, join, named } from "../tileset";

import { BRAZIER, BRAZIER_FLAMES } from "./rock/brazier";
import { CLIFFS, LEDGES } from "./rock/cliff";
import { COLUMNS } from "./rock/column";
import { ENTRANCE } from "./rock/entrance";
import { SPROUTS } from "./rock/sprout";
import { STATUE } from "./rock/statue";
import { KERBS, SLABS, STEPS } from "./rock/terrace";

/** The tiles of the mountain and of the dungeon's entrance. */
export const ROCK_TILES: Tiles = join(
	CLIFFS,
	LEDGES,
	cut("entrance", ENTRANCE),
	cut("slab", SLABS),
	named("steps", STEPS),
	named("slab-kerb", KERBS),
	named("sprout", SPROUTS),
	cutFrames("column", COLUMNS),
	cut("statue", STATUE),
	cut("brazier", BRAZIER),
	named("flame", BRAZIER_FLAMES),
);

export { FLAMES } from "./rock/brazier";
export { ROCK_REPEAT } from "./rock/cliff";
