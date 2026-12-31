/**
 * A link of the chain that broke.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A link of the chain that broke. */
export const BROKEN_LINK: Bitmap = drawn(["0MM0", "M00n", "0nn0"], PALETTE);
