/**
 * The tilesheet every room is built from: 32 by 32 grids of palette keys for floors, walls with all
 * their edges and corners, doorways and pillars. Palettes give the same drawings another look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "./sprite";
import type { Tiles } from "./tileset";

import { DUNGEON } from "./tiles/dungeon";
import { HOME } from "./tiles/home";
import { join } from "./tileset";

/** Tiles by name as they are drawn, in rows of keys, before a palette gives them their colors. */
export type TileSet = Readonly<Record<string, Grid>>;

/** The tiles of the caves by name, in their first set of colors. */
export const DUNGEON_TILES: Tiles = join(DUNGEON);

/** The tiles of the first home by name. */
export const HOME_TILES: Tiles = join(HOME);

export { cornerName, VARIANTS, wallName } from "./tiles/names";
export type { Opening } from "./tiles/names";
export { DUNGEON_PALETTES, HOME_PALETTE } from "./tiles/palettes";
