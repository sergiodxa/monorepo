/**
 * A rope around the prop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A rope around the prop. */
export const ROPE: Bitmap = drawn(["yyyyyyyyyy", "VyVyVyVyVy", "yyyyyyyyyy"], PALETTE);
