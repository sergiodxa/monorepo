/**
 * A drop of wax.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A drop of wax. */
export const WAX: Bitmap = drawn([".ww.", "wSSw", ".SS."], PALETTE);
