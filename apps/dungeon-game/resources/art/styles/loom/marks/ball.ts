/**
 * A ball of silk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A ball of silk. */
export const BALL: Bitmap = drawn([".00..", "0AB0.", "0BC0.", ".00..", "...B."], PALETTE);
