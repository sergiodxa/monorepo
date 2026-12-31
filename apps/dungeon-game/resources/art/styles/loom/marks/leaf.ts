/**
 * A leaf caught in the silk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A leaf caught in the silk. */
export const LEAF: Bitmap = drawn([".i.", "ij.", "j.."], PALETTE);
