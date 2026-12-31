/**
 * A shard of a pot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A shard of a pot. */
export const SHARD: Bitmap = drawn(["oo...", "oABo.", ".oBDo", "..oo."], PALETTE);
