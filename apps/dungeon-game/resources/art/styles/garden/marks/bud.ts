/**
 * A bud of the same rose.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bud of the same rose. */
export const BUD: Bitmap = drawn([".00.", "0PQ0", "0QR0", ".00."], PALETTE);
