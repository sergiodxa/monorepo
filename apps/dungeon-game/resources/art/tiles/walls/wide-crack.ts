/**
 * A wide crack along the top of a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A wide crack along the top of a wall. */
export const WIDE_CRACK: Bitmap = drawn(
	["..YYYYYY....", ".Y......YY..", "ZZZ.....ZZZZ", "...ZZZZZ...."],
	DUNGEON_PALETTES[0]!,
);
