/**
 * A little snow the wind left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A little snow the wind left. */
export const SNOW: Bitmap = drawn([".ggg.", "ghggg", ".hhh."], PALETTE);
