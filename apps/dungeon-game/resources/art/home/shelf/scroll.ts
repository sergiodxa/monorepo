/**
 * A scroll on the shelf at home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHELF_COLORS } from "./colors";

/** A scroll on the shelf at home. */
export const SCROLL: Bitmap = drawn([".gggggggg", "gwwwwwwwG", "ggggggggG"], SHELF_COLORS);
