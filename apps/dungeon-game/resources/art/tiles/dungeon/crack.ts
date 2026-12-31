/**
 * A crack in a brick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { DUNGEON_PALETTES } from "../palettes";

/** A crack in a brick. */
export const CRACK: Bitmap = drawn(["DE...", "BDE..", "..DEE", "...BD"], DUNGEON_PALETTES[0]!);
