/**
 * A cog on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A cog on the floor. */
export const COG: Bitmap = drawn([".0.0.", "0TB00", ".B0B.", "00BD0", ".0.0."], PALETTE);
