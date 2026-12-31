/**
 * A crack that crosses the top of a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A crack that crosses the top of a wall. */
export const STEEP_CRACK: Bitmap = drawn(
	["Z......", "YZ.....", ".YZZ...", "...YZ..", "....YZ.", "....YZ.", ".....YZ"],
	DUNGEON_PALETTES[0]!,
);
