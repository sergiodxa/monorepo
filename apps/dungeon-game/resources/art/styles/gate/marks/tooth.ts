/**
 * A tooth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A tooth. */
export const TOOTH: Bitmap = drawn([".00..", "0TU0.", ".0TU0", "..00."], PALETTE);
