/**
 * Splinters of a beam.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Splinters of a beam. */
export const SPLINTERS: Bitmap = drawn(["pq....", ".pqqr.", "...rr0"], PALETTE);
