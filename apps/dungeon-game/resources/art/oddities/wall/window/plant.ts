/**
 * The plant on the sill of a window that opens to nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { WALL_COLORS } from "../colors";

/** The plant on the sill of a window that opens to nothing. */
export const PLANT: Bitmap = drawn([".g.r.g.", "gr.g.rg", ".gggGg.", "..gGg.."], WALL_COLORS);
