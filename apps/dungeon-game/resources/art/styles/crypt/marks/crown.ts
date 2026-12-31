/**
 * The crown over a tomb.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The crown over a tomb. */
export const CROWN: Bitmap = drawn(["y.yy.y", "yyyyyy", "VyyyyV"], PALETTE);
