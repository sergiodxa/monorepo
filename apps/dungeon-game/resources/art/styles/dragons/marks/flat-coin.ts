/**
 * A coin of the hoard that lies flat.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A coin of the hoard that lies flat. */
export const FLAT_COIN: Bitmap = drawn([".ghh.", "hhhhu", ".uuu."], PALETTE);
