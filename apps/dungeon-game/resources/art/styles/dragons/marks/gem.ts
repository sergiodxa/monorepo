/**
 * A gem of the hoard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A gem of the hoard. */
export const GEM: Bitmap = drawn([".P.", "PrP", "rrp", ".p."], PALETTE);
