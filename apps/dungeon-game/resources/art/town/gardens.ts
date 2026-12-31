/**
 * The planted ground of the gardens as 32 by 32 tiles: turned earth in rows, the vegetables and flowers
 * that grow on it, and the scarecrow that looks after them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, join, named } from "../tileset";

import { CROP_ROWS } from "./gardens/crops";
import { SCARECROW } from "./gardens/scarecrow";
import { SOIL } from "./gardens/soil";

/** The tiles of the gardens. */
export const GARDEN_TILES: Tiles = join(
	{ soil: SOIL },
	named("crop", CROP_ROWS),
	cut("scarecrow", SCARECROW),
);

export { CROPS } from "./gardens/crops";
