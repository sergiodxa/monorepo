/**
 * The second of the runes around the entrance to the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The second of the runes around the entrance to the dungeon. */
export const SECOND_RUNE: Bitmap = drawn([".!!.", "!..!", ".!!.", ".!..", ".!!!"], TOWN_PALETTE);
