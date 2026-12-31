/**
 * A young mushroom.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A young mushroom. */
export const BUTTON: Bitmap = drawn([".00..", "0GH0.", "0HI0.", ".TV..", ".00.."], PALETTE);
