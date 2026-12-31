/**
 * A stain of blood.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A stain of blood. */
export const BLOOD: Bitmap = drawn([".rr..", "rrRr.", ".RRrr", "...r."], PALETTE);
