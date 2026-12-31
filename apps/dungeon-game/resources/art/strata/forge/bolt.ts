/**
 * A bolt's head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A bolt's head. */
export const BOLT: Bitmap = drawn([".TA.", "TAB0", "ABD0", ".00."], PALETTE);
