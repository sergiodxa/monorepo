/**
 * A nut that fell from the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A nut that fell from the wall. */
export const NUT: Bitmap = drawn([".oo.", "oTBo", "oB0D", ".oDo"], PALETTE);
