/**
 * A shard of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A shard of ice. */
export const SHARD: Bitmap = drawn(["..o..", ".oTo.", "oTAo.", "oABDo", ".ooo."], PALETTE);
