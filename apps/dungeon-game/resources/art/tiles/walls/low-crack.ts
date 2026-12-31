/**
 * A long crack along the top of a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A long crack along the top of a wall. */
export const LOW_CRACK: Bitmap = drawn(
	[".....YYYY", "..YYY....", ".YZZZZZZZ", "ZZ......."],
	DUNGEON_PALETTES[0]!,
);
