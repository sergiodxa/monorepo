/**
 * A little snow the wind brought in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A little snow the wind brought in. */
export const SNOW: Bitmap = drawn([".gg.", "ghhg", ".hh."], PALETTE);
