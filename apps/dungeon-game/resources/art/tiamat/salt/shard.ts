/**
 * A shard of salt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { LAIR_PALETTE } from "../lair-palette";

/** A shard of salt. */
export const SHARD: Bitmap = drawn(["..g.", ".gh.", ".ghu", "ghhu", "0uv0"], LAIR_PALETTE);
