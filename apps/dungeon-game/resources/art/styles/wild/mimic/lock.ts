/**
 * The lock, whose upper half stays with the lid. One of the pieces of the mimic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { only } from "../../../creatures/figure";

import { COLORS } from "./colors";

/** The lock, whose upper half stays with the lid. */
export const LOCK = Bitmap.parse(["oooo", "oyYo", "oYYo", "oooo"], { palettes: only(COLORS) });
