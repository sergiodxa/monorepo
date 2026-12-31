/**
 * A shard of marble.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A shard of marble. */
export const SHARD: Bitmap = drawn(["..0..", ".0A0.", "0ABD0", ".000."], PALETTE);
