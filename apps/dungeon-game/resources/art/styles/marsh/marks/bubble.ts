/**
 * A bubble of the mud.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bubble of the mud. */
export const BUBBLE: Bitmap = drawn([".l.", "lkl", ".l."], PALETTE);
