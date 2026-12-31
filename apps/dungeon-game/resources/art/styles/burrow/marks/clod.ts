/**
 * A clod of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A clod of earth. */
export const CLOD: Bitmap = drawn([".gg.", "giih", ".hh."], PALETTE);
