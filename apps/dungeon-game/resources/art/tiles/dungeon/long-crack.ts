/**
 * A crack that goes down the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A crack that goes down the wall. */
export const LONG_CRACK: Bitmap = drawn(
	["0...", "E0..", "BE0.", ".E0.", "..E0", "..B0", "...0"],
	DUNGEON_PALETTES[0]!,
);
