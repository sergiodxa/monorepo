/**
 * A chip of stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A chip of stone. */
export const CHIP: Bitmap = drawn([".B0", "BD0", "00."], PALETTE);
