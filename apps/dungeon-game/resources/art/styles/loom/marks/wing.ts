/**
 * The wing of a moth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The wing of a moth. */
export const WING: Bitmap = drawn([".kk..", "klk..", ".kkk.", "...k."], PALETTE);
