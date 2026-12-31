/**
 * A piece of glazed brick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A piece of glazed brick. */
export const SHARD: Bitmap = drawn(["00..", "0W0.", "0UW0", ".000"], PALETTE);
