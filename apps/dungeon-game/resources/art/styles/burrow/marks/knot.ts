/**
 * The knot of a root.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The knot of a root. */
export const KNOT: Bitmap = drawn([".00.", "0ZZ0", "0ZZ0", ".00."], PALETTE);
