/**
 * The plates of the hinges, seen from behind. One of the pieces of the mimic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { only } from "../../../creatures/figure";

import { COLORS } from "./colors";

/** The plates of the hinges, seen from behind. */
export const HINGE = Bitmap.parse(["oooo", "olMo", "omMo", "oooo"], { palettes: only(COLORS) });
