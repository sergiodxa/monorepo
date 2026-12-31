/**
 * A coin of the hoard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A coin of the hoard. */
export const COIN: Bitmap = drawn([".gg.", "ghhu", "ghhu", ".uu."], PALETTE);
