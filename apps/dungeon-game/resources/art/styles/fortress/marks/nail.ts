/**
 * A nail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A nail. */
export const NAIL: Bitmap = drawn(["00..", "0m0.", ".0n0", "..00"], PALETTE);
